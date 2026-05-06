# ZPL 标签动态生成与渲染技术实施方案

## 1. 概述 (Overview)

本文档旨在说明如何基于现有的固定格式 ZPL 文件，将其重构为动态模板，并通过提取接口字段实现与业务系统的对接。本方案包括了模板参数化、API 数据模型设计、核心业务逻辑以及使用开源组件进行标签预览和实物打印的技术架构。

---

## 2. ZPL 模板参数化 (Template Parameterization)

原始的 ZPL 文件中硬编码了业务数据（如数量 `1350`，零件号 `VP7L1W 4B496 AC` 等）。实施的第一步是将这些静态值替换为动态插值变量（例如使用 `${}` 或 `{{}}` 语法，视后端模板引擎而定）。

**改造示例 (片段)：**
```zpl
^A0R,108,108^FO1071,204^FD{{partNumber}}^FS
^A0R,90,90^FO486,1095^FD{{quantity}}^FS
^A0R,90,90^FO780,258^FD{{supplierName}}^FS
^B^A0R,50,50^FO0,81^FD{{traceabilityNumber}}^FS
```

---

## 3. API 数据字典与模型 (Data Schema)

为保证前端表单/业务后端能够正确向模板引擎提供数据，我们抽象出以下 JSON Payload 结构，代表生成一张标准追溯标签所需的全部动态参数：

| 字段名 (Field) | 数据类型 (Type) | 示例值 | 关联 ZPL 表现形式 |
| :--- | :--- | :--- | :--- |
| `partNumber` | `String` | `"VP7L1W 4B496 AC"` | 零件号。渲染普通文本及 Code 128 条码（前缀 `P`）。 |
| `quantity` | `Integer` | `1350` | 数量。渲染普通文本及 Code 39 条码（前缀 `Q`）。 |
| `serialNumber` | `String` | `"420954430"` | 序列号。渲染普通文本及 Code 39 条码（前缀 `S`）。 |
| `mfgDate` | `String` | `"12/01/2020"` | 生产日期。常规格式为 `MM/DD/YYYY`。 |
| `lotNumber` | `String` | `"2458519003"` | 批次号。 |
| `supplierName` | `String` | `"KAMAX INC."` | 供应商名称，大字打印。 |
| `supplierAddress1` | `String` | `"Relyans Max Inc."` | 供应商地址行 1 (公司名/子名称) |
| `supplierAddress2` | `String` | `"1805 Bowers Road"` | 供应商地址行 2 (街道) |
| `supplierCityStateZip` | `String` | `"Lapeer, MI 48446"` | 供应商地址行 3 (城市及邮编) |
| `countryOfOrigin` | `String` | `"US"` | 原产国。 |
| `packer` | `String` | `"BOLLER"` | 包装员名称。 |
| `internalCode` | `String` | `"Z5Z_01_089_300 ul_prt005"`| 内部流转标识或模板号。 |

---

## 4. 核心业务逻辑：Traceability Number (追溯码) 组装

标签中的核心追溯大条码数据 `traceabilityNumber` 是一个复合字段，出于解耦和安全性考虑，建议**不从前端传入，而是由后端 API 组装**。

**拼接规则：**
1. **零件号 (Part Number)**
2. **5 个空格**
3. **供应商名称前五位 (Supplier Prefix)**，大写
4. **数量 (Quantity)**，长度 6 位，不足左侧补零 (如 `001350`)
5. **日期 (Date)**，格式转换为 `YYYYMMDD`
6. **序列号 (Serial Number)**

**伪代码示例：**
```javascript
const qty_padded = String(payload.quantity).padStart(6, '0');
const [mm, dd, yyyy] = payload.mfgDate.split('/');
const date_compact = `${yyyy}${mm}${dd}`;
const supp_prefix = payload.supplierName.substring(0, 5).toUpperCase();

const traceabilityNumber = `${payload.partNumber}     ${supp_prefix}${qty_padded}${date_compact}${payload.serialNumber}`;
```

---

## 5. 标签预览与渲染方案 (Labelary API)

在用户于前端填写完表单后，通常需要提供“所见即所得”的预览功能。我们采用目前主流的开源/免费 ZPL 渲染组件 **Labelary**。

### 5.1 渲染接口规范
- **API URL**: `http://api.labelary.com/v1/printers/{dpmm}/labels/{width}x{height}/{index}/`
- **打印机密度 (dpmm)**: 根据原始 ZPL `^PW1200` 推导，建议设为 300dpi，即 `12dpmm`。
- **标签尺寸**: 宽 4 英寸 x 高 6 英寸 (`4x6`)。
- **请求方法**: `POST` (或使用 `GET` 在 URL 传递参数)。
- **Header**: 包含 `Accept: image/png` 或 `Accept: application/pdf`。
- **Body**: 经过模板引擎渲染后的纯文本 ZPL 字符串。

---

## 6. 系统架构设计建议

针对上述流程，推荐采用以下系统分层架构实现标签模块：

```mermaid
graph TD
    A[前端 Form Builder] -->|提交标签数据 JSON| B(后端 API Gateway / Service)
    B --> C{ZPL 模板引擎}
    C -->|映射数据 & 组装追溯码| D[完整 ZPL 字符串]
    D --> E{模式选择}
    E -->|预览模式| F[请求 Labelary API]
    F -->|返回 PNG 图片流| A
    E -->|打印模式| G[通过 TCP:9100 协议]
    G --> H[车间 Zebra 打印机]
```

1. **前端层**: 负责渲染表单收集业务人员的输入，并发送 JSON 到后端。
2. **后端层 (Node.js/Java/Python)**: 
   - 接收 JSON 验证数据合法性。
   - 组装 `traceabilityNumber` 等复合字段。
   - 读取 ZPL 模板，执行变量替换。
3. **输出层**:
   - 若用户点击“预览”，后端则将 ZPL 转发给 Labelary API 并返回图片流给前端展示。
   - 若用户点击“打印”，后端通过网络 Socket 直接发送原始 ZPL 指令给对应的物理打印机 IP 和 9100 端口，实现毫秒级物理打印。
