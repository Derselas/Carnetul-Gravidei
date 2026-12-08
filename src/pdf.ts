import { t } from "./i18n";
import { jsPDF } from "jspdf";
export async function makePdf(paper: HTMLElement) {
  const response = await fetch(`${import.meta.env.BASE_URL}fonts/DejaVuSans.ttf`);
  if (!response.ok) throw Error("Font indisponibil");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 16384)
    binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
  const pdf = new jsPDF({ format: "a4", unit: "mm", compress: true });
  pdf.addFileToVFS("Cabinet.ttf", btoa(binary));
  pdf.addFont("Cabinet.ttf", "Cabinet", "normal");
  pdf.setFont("Cabinet");
  let y = 18;
  for (const el of paper.querySelectorAll("h1,h2,p,small,.entry>b")) {
    const heading = el.tagName === "H1" || el.tagName === "H2",
      size = el.tagName === "H1" ? 21 : heading ? 14 : 10;
    if (heading) {
      if (y > 249) {
        pdf.addPage();
        y = 18;
      }
      y += 4;
    }
    pdf.setFontSize(size);
    pdf.setTextColor(heading ? "#30496e" : "#293d5c");
    const lines = pdf.splitTextToSize(
      (el.textContent || "").replace(/\s+/g, " ").trim(),
      174,
    );
    for (const line of lines) {
      if (y > 276) {
        pdf.addPage();
        y = 18;
      }
      pdf.text(line, 18, y);
      y += size * 0.45;
    }
    y += 2;
  }
  for (let i = 1; i <= pdf.getNumberOfPages(); i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setTextColor("#777078");
    pdf.text("CronoBebe", 18, 287);
    pdf.setFontSize(7);
    pdf.text(`© ${new Date().getFullYear()} Negrea Danut. ${t("Toate drepturile rezervate.")}`, 18, 292);
    pdf.text(i + " / " + pdf.getNumberOfPages(), 192, 287, { align: "right" });
  }
  pdf.save("rezumat-medical.pdf");
}
