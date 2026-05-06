import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const data = await request.json();

    const zpl_template = `
^XA
^FWN^CFD,24^PW1200^LH0,0
^CI0^MNY^MTT^MD0^POI^PMN^LRN
^XZ
^XA
^DFR:TEMP_FMT.ZPL
^LRN
^XZ
^XA
^XFR:TEMP_FMT.ZPL
^FO597,0^GB4,1798,4,B,0^FS
^FO297,0^GB4,1798,4,B,0^FS
^FO300,900^GB601,4,4,B,0^FS
^A0R,108,108^FO1071,204^FD${data.partNumber}^FS
^A0R,24,24^FO846,27^FDSUPPLIER CODE^FS
^A0R,24,24^FO546,27^FDSERIAL^FS
^A0R,90,90^FO486,1095^FD${data.quantity}^FS
^A0R,90,90^FO780,258^FD${data.supplierName}^FS
^A0R,90,90^FO486,204^FD${data.serialNumber}^FS
^FO897,0^GB4,1798,4,B,0^FS
^A0R,24,24^FO249,27^FDTRACEABILITY NUMBER^FS
^A0R,24,24^FO1146,27^FDPART^FS
^A0R,24,24^FO546,936^FDQUANTITY^FS
^B^A0R,50,50^FO0,81^FD${data.traceabilityNumber}^FS
^A0R,24,24^FO846,936^FDMFG. DATE^FS
^A0R,90,90^FO717,954^FD${data.mfgDate}^FS
^A0R,24,24^FO249,1419^FDPACKER:   ${data.packer}^FS
^BY4,2.0^FO324,117^B3R,N,150,N,N^FDS${data.serialNumber}^FS
^BY3^FO78,48^BCR,150,N^FV${data.traceabilityNumber}^FS
^BY4,2.0^FO324,993^B3R,N,150,N,N^FDQ${data.quantity}^FS
^BY3^FO915,117^BCR,150,N,N,N^FDP${data.partNumber}^FS
^A0R,60,60^FO603,936^FDLOT: ${data.lotNumber}^FS
^A0R,30,30^FO744,36^FD${data.supplierAddress1}^FS
^A0R,30,30^FO705,36^FD${data.supplierAddress2}^FS
^A0R,30,30^FO666,36^FD${data.supplierCityStateZip}^FS
^A0R,48,48^FO921,1140^FD^FS
^A0R,30,30^FO618,33^FDCOUNTRY OF ORIGIN: ${data.countryOfOrigin}^FS
^A0R,30,30^FO10,1220^FD${data.internalCode}^FS
^PQ1,0,1,Y
^XZ
^XA
^IDR:TEMP_FMT.ZPL
^XZ`;

    // Fetch from Labelary
    const labelaryUrl = "http://api.labelary.com/v1/printers/12dpmm/labels/4x6/0/";
    
    const response = await fetch(labelaryUrl, {
      method: "POST",
      headers: {
        "Accept": "image/png",
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: zpl_template
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({ error: "Failed to generate label from Labelary", details: errorText }, { status: response.status });
    }

    // Convert binary to base64
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Image = `data:image/png;base64,${buffer.toString('base64')}`;

    return NextResponse.json({ success: true, imageBase64: base64Image });

  } catch (error: any) {
    console.error("API Error:", error);
    return NextResponse.json({ error: "Internal Server Error", details: error.message }, { status: 500 });
  }
}
