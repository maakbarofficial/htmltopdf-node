import PdfPrinter from "pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts.js";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "5mb", // allow large HTML
    },
  },
};

const fonts = {
  Roboto: {
    normal: "Roboto-Regular.ttf",
    bold: "Roboto-Medium.ttf",
    italics: "Roboto-Italic.ttf",
    bolditalics: "Roboto-MediumItalic.ttf",
  },
};

export default async function handler(req, res) {
  // ------------------------
  // CORS HEADERS
  // ------------------------
  res.setHeader("Access-Control-Allow-Origin", "*"); // or set your frontend domain
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // Handle preflight OPTIONS request
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Only POST allowed" });
  }

  try {
    const { html, filename } = req.body;
    if (!html) return res.status(400).json({ error: "HTML is required" });

    // Simple HTML -> pdfmake content
    const content = html
      .replace(/<h1>(.*?)<\/h1>/gi, (_, text) => `{ text: "${text}", fontSize: 18, bold: true },`)
      .replace(/<h2>(.*?)<\/h2>/gi, (_, text) => `{ text: "${text}", fontSize: 16, bold: true },`)
      .replace(/<p>(.*?)<\/p>/gi, (_, text) => `{ text: "${text}", fontSize: 12 },`);

    const docDefinition = {
      pageSize: "A4",
      pageMargins: [40, 40, 40, 40],
      content: content ? eval(`[${content}]`) : [],
      defaultStyle: { font: "Roboto" },
    };

    const printer = new PdfPrinter(fonts);
    const pdfDoc = printer.createPdfKitDocument(docDefinition, { 
      vfs: pdfFonts.pdfMake.vfs 
    });

    const chunks = [];
    pdfDoc.on("data", (chunk) => chunks.push(chunk));
    pdfDoc.on("end", () => {
      const pdfBuffer = Buffer.concat(chunks);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${filename || "document"}.pdf"`
      );
      res.send(pdfBuffer);
    });

    pdfDoc.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "PDF generation failed", message: err.message });
  }
}