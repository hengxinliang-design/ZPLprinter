const url = "http://api.labelary.com/v1/printers/12dpmm/labels/4x6/0/";
const zpl = "^XA^FO50,50^A0N,50,50^FDTest^FS^XZ";
fetch(url, {
  method: "POST",
  headers: { 
    "Accept": "image/png",
    "Content-Type": "application/x-www-form-urlencoded"
  },
  body: zpl
}).then(async r => {
  console.log(r.status);
  if(r.status === 200) console.log("OK");
});
