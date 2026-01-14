import PdfPrinter from "pdfmake";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "5mb",
    },
  },
};

// Standard fonts required by pdfmake
const fonts = {
  Roboto: {
    normal: Buffer.from(
      require("pdfmake/build/vfs_fonts.js").pdfMake.vfs["Roboto-Regular.ttf"],
      "base64"
    ),
    bold: Buffer.from(
      require("pdfmake/build/vfs_fonts.js").pdfMake.vfs["Roboto-Medium.ttf"],
      "base64"
    ),
    italics: Buffer.from(
      require("pdfmake/build/vfs_fonts.js").pdfMake.vfs["Roboto-Italic.ttf"],
      "base64"
    ),
    bolditalics: Buffer.from(
      require("pdfmake/build/vfs_fonts.js").pdfMake.vfs["Roboto-MediumItalic.ttf"],
      "base64"
    ),
  },
};

export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Only POST allowed" });
  }

  try {
    const { html, filename } = req.body;

    if (!html) {
      return res.status(400).json({ error: "HTML is required in body" });
    }

    // Very simple HTML -> PDF conversion:
    // pdfmake does not take raw HTML. We'll convert some basic HTML tags manually.
    // For complex HTML, you need a parser or define content manually.
    const content = html
      .replace(/<h1>(.*?)<\/h1>/gi, (_, text) => `{ text: "${text}", fontSize: 18, bold: true },`)
      .replace(/<h2>(.*?)<\/h2>/gi, (_, text) => `{ text: "${text}", fontSize: 16, bold: true },`)
      .replace(/<p>(.*?)<\/p>/gi, (_, text) => `{ text: "${text}", fontSize: 12 },`);

    const docDefinition = {
      pageSize: "A4",
      pageMargins: [40, 40, 40, 40],
      content: [
        // Use eval to turn string into object array (simple solution)
        ...(content ? eval(`[${content}]`) : []),
      ],
      defaultStyle: { font: "Roboto" },
    };

    const printer = new PdfPrinter(fonts);
    const pdfDoc = printer.createPdfKitDocument(docDefinition);

    const chunks = [];
    pdfDoc.on("data", (chunk) => chunks.push(chunk));
    pdfDoc.on("end", () => {
      const result = Buffer.concat(chunks);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${filename || "document"}.pdf"`
      );
      res.send(result);
    });
    pdfDoc.end();
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: "PDF generation failed",
      message: err.message,
    });
  }
}