import { jsPDF } from "jspdf";
import { BudgetRequest } from "../types";

export interface SealAndSignatureConfig {
  signerName: string;
  signerTitle: string;
  companyNIF: string;
  stampText: string;
  stampLocation: string;
  stampStyle: "circular" | "rectangular" | "badge" | "minimal";
  stampColor: "blue" | "red" | "emerald" | "amber" | "black";
  layoutTheme: "minimal" | "modern" | "executive";
  includeHash: boolean;
  hash: string;
  signatureImgUrl?: string | null;
  showStampOnBudget: boolean;
  showStampOnInvoice: boolean;
}

export function getDefaultSealConfig(): SealAndSignatureConfig {
  return {
    signerName: localStorage.getItem("lns_digital_signature_name") || "Lectícia Nicolaud da Silva",
    signerTitle: localStorage.getItem("lns_digital_signature_title") || "Diretora Criativa & Founder — LNS Creative Design",
    companyNIF: localStorage.getItem("lns_stamp_nif") || "5417089123",
    stampText: localStorage.getItem("lns_stamp_text") || "APROVADO & AUTENTICADO",
    stampLocation: localStorage.getItem("lns_stamp_location") || "Viana, Luanda, Angola",
    stampStyle: (localStorage.getItem("lns_stamp_style") as any) || "circular",
    stampColor: (localStorage.getItem("lns_stamp_color") as any) || "blue",
    layoutTheme: (localStorage.getItem("lns_layout_theme") as any) || "modern",
    includeHash: localStorage.getItem("lns_stamp_include_hash") !== "false",
    hash: localStorage.getItem("lns_digital_signature_hash") || "LNS-DSG-2026-X8Y9Z0",
    signatureImgUrl: localStorage.getItem("lns_digital_signature_img") || null,
    showStampOnBudget: localStorage.getItem("lns_stamp_on_budget") !== "false",
    showStampOnInvoice: localStorage.getItem("lns_stamp_on_invoice") !== "false",
  };
}

export function saveSealConfig(config: Partial<SealAndSignatureConfig>): void {
  if (config.signerName !== undefined) localStorage.setItem("lns_digital_signature_name", config.signerName);
  if (config.signerTitle !== undefined) localStorage.setItem("lns_digital_signature_title", config.signerTitle);
  if (config.companyNIF !== undefined) localStorage.setItem("lns_stamp_nif", config.companyNIF);
  if (config.stampText !== undefined) localStorage.setItem("lns_stamp_text", config.stampText);
  if (config.stampLocation !== undefined) localStorage.setItem("lns_stamp_location", config.stampLocation);
  if (config.stampStyle !== undefined) localStorage.setItem("lns_stamp_style", config.stampStyle);
  if (config.stampColor !== undefined) localStorage.setItem("lns_stamp_color", config.stampColor);
  if (config.layoutTheme !== undefined) localStorage.setItem("lns_layout_theme", config.layoutTheme);
  if (config.includeHash !== undefined) localStorage.setItem("lns_stamp_include_hash", String(config.includeHash));
  if (config.showStampOnBudget !== undefined) localStorage.setItem("lns_stamp_on_budget", String(config.showStampOnBudget));
  if (config.showStampOnInvoice !== undefined) localStorage.setItem("lns_stamp_on_invoice", String(config.showStampOnInvoice));
  if (config.signatureImgUrl !== undefined) {
    if (config.signatureImgUrl) {
      localStorage.setItem("lns_digital_signature_img", config.signatureImgUrl);
    } else {
      localStorage.removeItem("lns_digital_signature_img");
    }
  }
}

/**
 * Draws the structured Official Rubber Stamp (Carimbo) and Signature onto a jsPDF document
 */
export function drawLNSOfficialSealAndSignature(
  doc: jsPDF,
  startX: number,
  startY: number,
  customConfig?: Partial<SealAndSignatureConfig>,
  documentType: "budget" | "invoice" = "budget"
): void {
  const config = { ...getDefaultSealConfig(), ...customConfig };

  // Check if active for this document type
  if (documentType === "budget" && !config.showStampOnBudget) return;
  if (documentType === "invoice" && !config.showStampOnInvoice) return;

  // Determine color palette based on chosen stamp ink color
  let strokeColor: [number, number, number] = [30, 58, 138];  // Blue
  let fillColor: [number, number, number] = [239, 246, 255];
  let textColor: [number, number, number] = [30, 58, 138];

  switch (config.stampColor) {
    case "red":
      strokeColor = [153, 27, 27];
      fillColor = [254, 242, 242];
      textColor = [153, 27, 27];
      break;
    case "emerald":
      strokeColor = [5, 150, 105];
      fillColor = [236, 253, 245];
      textColor = [4, 120, 87];
      break;
    case "amber":
      strokeColor = [217, 119, 6];
      fillColor = [254, 243, 199];
      textColor = [180, 83, 9];
      break;
    case "black":
      strokeColor = [24, 24, 27];
      fillColor = [244, 244, 245];
      textColor = [24, 24, 27];
      break;
    case "blue":
    default:
      strokeColor = [30, 58, 138];
      fillColor = [239, 246, 255];
      textColor = [30, 58, 138];
      break;
  }

  const stampWidth = 38;
  const stampHeight = 25;
  const maxUsableWidth = stampWidth - 4; // 34mm max usable text width inside stamp

  // Helper to dynamically scale down font size until text fits strictly inside maxUsableWidth (in mm)
  const fitText = (textStr: string, initialSize: number, minSize: number = 2.8) => {
    let size = initialSize;
    doc.setFontSize(size);
    try {
      while (doc.getTextWidth(textStr) > maxUsableWidth && size > minSize) {
        size -= 0.1;
        doc.setFontSize(size);
      }
    } catch {
      doc.setFontSize(initialSize);
    }
    return size;
  };

  const rawStampText = (config.stampText || "APROVADO").toUpperCase().trim();
  let centerText = rawStampText;
  if (!centerText.includes("★") && centerText.length <= 22) {
    centerText = `★ ${centerText} ★`;
  }

  const locationText = `CARIMBO OFICIAL • ${(config.stampLocation || "LUANDA").toUpperCase().trim()}`;
  const companyNIFText = `NIF: ${config.companyNIF || "01007672LA040"}`;

  // 1. Draw Official Stamp Box on the LEFT (startX)
  if (config.stampStyle === "circular" || !config.stampStyle) {
    // Outer Rubber Stamp Box
    doc.setFillColor(fillColor[0], fillColor[1], fillColor[2]);
    doc.setDrawColor(strokeColor[0], strokeColor[1], strokeColor[2]);
    doc.setLineWidth(0.6);
    doc.roundedRect(startX, startY, stampWidth, stampHeight, 2.5, 2.5, "FD");

    // Inner Stamp Border Line
    doc.setLineWidth(0.2);
    doc.roundedRect(startX + 1, startY + 1, stampWidth - 2, stampHeight - 2, 1.8, 1.8, "S");

    // Top Stamp Header
    doc.setFont("helvetica", "bold");
    fitText("LNS CREATIVE DESIGN", 5.2);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text("LNS CREATIVE DESIGN", startX + stampWidth / 2, startY + 5.2, { align: "center" });

    // Divider Line inside Stamp
    doc.setLineWidth(0.2);
    doc.line(startX + 3, startY + 7, startX + stampWidth - 3, startY + 7);

    // Center Official Stamp Text
    doc.setFont("helvetica", "bold");
    fitText(centerText, 5.2);
    doc.text(centerText, startX + stampWidth / 2, startY + 11.5, { align: "center" });

    // NIF
    doc.setFont("courier", "bold");
    fitText(companyNIFText, 4.8);
    doc.text(companyNIFText, startX + stampWidth / 2, startY + 15.8, { align: "center" });

    // Bottom Stamp Location
    doc.setFont("helvetica", "bold");
    fitText(locationText, 4.6);
    doc.text(locationText, startX + stampWidth / 2, startY + 20.8, { align: "center" });

  } else if (config.stampStyle === "rectangular") {
    doc.setFillColor(fillColor[0], fillColor[1], fillColor[2]);
    doc.setDrawColor(strokeColor[0], strokeColor[1], strokeColor[2]);
    doc.setLineWidth(0.8);
    doc.rect(startX, startY, stampWidth, stampHeight, "FD");

    doc.setLineWidth(0.2);
    doc.rect(startX + 1, startY + 1, stampWidth - 2, stampHeight - 2, "S");

    doc.setFont("helvetica", "bold");
    fitText("CARIMBO DE EMISSÃO", 5.2);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text("CARIMBO DE EMISSÃO", startX + stampWidth / 2, startY + 5.2, { align: "center" });

    doc.setFont("courier", "bold");
    fitText(companyNIFText, 4.8);
    doc.text(companyNIFText, startX + stampWidth / 2, startY + 10.5, { align: "center" });

    doc.setFont("helvetica", "bold");
    fitText(centerText, 5.2);
    doc.text(centerText, startX + stampWidth / 2, startY + 15.5, { align: "center" });

    const sedeText = `Sede: ${config.stampLocation || "LUANDA"}`;
    doc.setFont("helvetica", "bold");
    fitText(sedeText, 4.6);
    doc.text(sedeText, startX + stampWidth / 2, startY + 20.5, { align: "center" });

  } else if (config.stampStyle === "badge") {
    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.6);
    doc.roundedRect(startX, startY, stampWidth, stampHeight, 3, 3, "FD");

    doc.setFont("helvetica", "bold");
    fitText("✔ SELO DIGITAL CERTIFICADO", 5.0);
    doc.setTextColor(5, 150, 105);
    doc.text("✔ SELO DIGITAL CERTIFICADO", startX + stampWidth / 2, startY + 5.8, { align: "center" });

    doc.setFont("helvetica", "normal");
    const badgeNif = `NIF Oficial: ${config.companyNIF || "01007672LA040"}`;
    fitText(badgeNif, 4.6);
    doc.setTextColor(15, 118, 110);
    doc.text(badgeNif, startX + stampWidth / 2, startY + 11, { align: "center" });

    const badgeSede = `Sede: ${config.stampLocation || "LUANDA"}`;
    fitText(badgeSede, 4.6);
    doc.text(badgeSede, startX + stampWidth / 2, startY + 15.8, { align: "center" });

    if (config.includeHash && config.hash) {
      const hashText = `HASH: ${config.hash.slice(0, 16)}`;
      doc.setFont("courier", "bold");
      fitText(hashText, 4.0);
      doc.text(hashText, startX + stampWidth / 2, startY + 20.8, { align: "center" });
    }
  } else {
    // Minimal
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.4);
    doc.roundedRect(startX, startY, stampWidth, stampHeight, 2, 2, "S");

    const minHeader = `LNS DESIGN • NIF ${config.companyNIF}`;
    doc.setFont("helvetica", "bold");
    fitText(minHeader, 4.8);
    doc.setTextColor(51, 65, 85);
    doc.text(minHeader, startX + 2, startY + 6.8);

    const minAuth = `Autenticação: ${config.stampText}`;
    doc.setFont("helvetica", "normal");
    fitText(minAuth, 4.6);
    doc.text(minAuth, startX + 2, startY + 12.8);
  }

  // 2. Draw Signature Image or Signer Info on the RIGHT (sigX)
  const sigX = startX + stampWidth + 5;
  const sigWidth = 36;

  if (config.signatureImgUrl) {
    try {
      let renderW = 30;
      let renderH = 11;

      try {
        const props = doc.getImageProperties(config.signatureImgUrl);
        if (props && props.width && props.height) {
          const ratio = props.width / props.height;
          const maxW = 34;
          const maxH = 11;
          if (ratio > maxW / maxH) {
            renderW = maxW;
            renderH = maxW / ratio;
          } else {
            renderH = maxH;
            renderW = maxH * ratio;
          }
        }
      } catch {
        // Fallback dimensions
      }

      const imgX = sigX + (sigWidth - renderW) / 2;
      const imgY = startY + (11 - renderH) / 2;
      doc.addImage(config.signatureImgUrl, "PNG", imgX, imgY, renderW, renderH);
    } catch (e) {
      console.error("Erro ao desenhar imagem da assinatura no PDF:", e);
    }
  } else {
    // Simulated Cursive Signature Text
    doc.setFont("times", "bolditalic");
    doc.setFontSize(9.5);
    doc.setTextColor(30, 58, 138);
    doc.text(config.signerName || "Lectícia Nicolaud", sigX + sigWidth / 2, startY + 8, { align: "center" });
  }

  // Signature Line
  const lineY = startY + 12.5;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.line(sigX, lineY, sigX + sigWidth, lineY);

  // Signer Name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.setTextColor(15, 23, 42);
  doc.text(config.signerName || "Lectícia Nicolaud da Silva", sigX, lineY + 3.8);

  // Signer Title
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139);
  const titleText = config.signerTitle || "Diretora Criativa & Founder";
  doc.text(titleText.length > 30 ? titleText.slice(0, 30) + "..." : titleText, sigX, lineY + 7.2);

  // Certificate Hash
  if (config.includeHash && config.hash) {
    doc.setFont("courier", "normal");
    doc.setFontSize(4.8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Certific.: ${config.hash}`, sigX, lineY + 10.2);
  }
}

/**
 * Exports ONLY the Signature Image as a PNG download
 */
export function exportSignatureOnlyPNG(signatureImgUrl?: string | null, signerName?: string): void {
  const name = (signerName || "Lecticia_Nicolaud").replace(/\s+/g, "_");
  const fileName = `Assinatura_LNS_${name}.png`;

  if (signatureImgUrl && signatureImgUrl.startsWith("data:image/")) {
    const link = document.createElement("a");
    link.href = signatureImgUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  // If no base64 image, draw a high-res cursive signature on canvas
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 200;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = "bold italic 42px Georgia, serif";
  ctx.fillStyle = "#1e3a8a"; // Navy blue ink
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(signerName || "Lectícia Nicolaud da Silva", canvas.width / 2, canvas.height / 2);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Exports ONLY the Stamp/Carimbo as a high-resolution PNG with transparent background
 */
export function exportStampOnlyPNG(customConfig?: Partial<SealAndSignatureConfig>): void {
  const config = { ...getDefaultSealConfig(), ...customConfig };
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  let stroke = "#1e3a8a";
  let bg = "rgba(239, 246, 255, 0.95)";
  let text = "#1e3a8a";

  if (config.stampColor === "red") {
    stroke = "#991b1b"; bg = "rgba(254, 242, 242, 0.95)"; text = "#991b1b";
  } else if (config.stampColor === "emerald") {
    stroke = "#059669"; bg = "rgba(236, 253, 245, 0.95)"; text = "#047857";
  } else if (config.stampColor === "amber") {
    stroke = "#d97706"; bg = "rgba(254, 243, 199, 0.95)"; text = "#b45309";
  } else if (config.stampColor === "black") {
    stroke = "#18181b"; bg = "rgba(244, 244, 245, 0.95)"; text = "#18181b";
  }

  const padding = 20;
  const w = canvas.width - padding * 2;
  const h = canvas.height - padding * 2;
  const x = padding;
  const y = padding;

  if (config.stampStyle === "badge") {
    ctx.fillStyle = "rgba(236, 253, 245, 0.95)";
    ctx.strokeStyle = "#059669";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 30);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#047857";
    ctx.textAlign = "center";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("✔ SELO DIGITAL CERTIFICADO", canvas.width / 2, y + 60);

    ctx.strokeStyle = "#a7f3d0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 30, y + 85);
    ctx.lineTo(x + w - 30, y + 85);
    ctx.stroke();

    ctx.font = "bold 24px monospace";
    ctx.fillStyle = "#0f766e";
    ctx.fillText(`NIF Oficial: ${config.companyNIF}`, canvas.width / 2, y + 140);

    ctx.font = "bold 21px sans-serif";
    ctx.fillStyle = "#047857";
    ctx.fillText(`Sede: ${config.stampLocation}`, canvas.width / 2, y + 195);

    ctx.font = "bold 18px monospace";
    ctx.fillStyle = "#059669";
    ctx.fillText(`HASH: ${(config.hash || "LNS-DSG-2026").slice(0, 18)}`, canvas.width / 2, y + 250);

  } else {
    ctx.fillStyle = bg;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = config.stampStyle === "rectangular" ? 6 : 5;

    ctx.beginPath();
    if (config.stampStyle === "minimal") {
      ctx.roundRect(x, y, w, h, 16);
    } else if (config.stampStyle === "rectangular") {
      ctx.rect(x, y, w, h);
    } else {
      ctx.roundRect(x, y, w, h, 28);
    }
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    if (config.stampStyle === "rectangular") {
      ctx.rect(x + 10, y + 10, w - 20, h - 20);
    } else {
      ctx.roundRect(x + 10, y + 10, w - 20, h - 20, 20);
    }
    ctx.stroke();

    ctx.fillStyle = text;
    ctx.textAlign = "center";
    ctx.font = "black 26px sans-serif";
    ctx.fillText("LNS CREATIVE DESIGN", canvas.width / 2, y + 65, 380);

    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 40, y + 85);
    ctx.lineTo(x + w - 40, y + 85);
    ctx.stroke();

    ctx.font = "bold 24px sans-serif";
    const centerTxt = (config.stampText || "APROVADO & AUTENTICADO").toUpperCase();
    const formattedCenter = centerTxt.includes("★") ? centerTxt : `★ ${centerTxt} ★`;
    ctx.fillText(formattedCenter, canvas.width / 2, y + 135, 380);

    ctx.font = "bold 22px monospace";
    ctx.fillText(`NIF: ${config.companyNIF}`, canvas.width / 2, y + 190, 380);

    ctx.font = "bold 18px sans-serif";
    ctx.fillText(`CARIMBO OFICIAL • ${(config.stampLocation || "VIANA, LUANDA").toUpperCase()}`, canvas.width / 2, y + 245, 380);
  }

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `Carimbo_Oficial_LNS_${config.companyNIF}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Exports BOTH Stamp & Signature together on a single high-res PNG with custom position offsets
 */
export function exportCombinedStampAndSignaturePNG(
  customConfig?: Partial<SealAndSignatureConfig>,
  offsets?: { stampX?: number; stampY?: number; sigX?: number; sigY?: number }
): void {
  const config = { ...getDefaultSealConfig(), ...customConfig };
  const stampXOff = offsets?.stampX || 0;
  const stampYOff = offsets?.stampY || 0;
  const sigXOff = offsets?.sigX || 0;
  const sigYOff = offsets?.sigY || 0;

  const canvas = document.createElement("canvas");
  canvas.width = 1100;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. Draw Stamp on Left
  const stampCanvas = document.createElement("canvas");
  stampCanvas.width = 500;
  stampCanvas.height = 300;
  const sCtx = stampCanvas.getContext("2d");
  if (sCtx) {
    let stroke = "#1e3a8a";
    let bg = "rgba(239, 246, 255, 0.95)";
    let text = "#1e3a8a";

    if (config.stampColor === "red") {
      stroke = "#991b1b"; bg = "rgba(254, 242, 242, 0.95)"; text = "#991b1b";
    } else if (config.stampColor === "emerald") {
      stroke = "#059669"; bg = "rgba(236, 253, 245, 0.95)"; text = "#047857";
    } else if (config.stampColor === "amber") {
      stroke = "#d97706"; bg = "rgba(254, 243, 199, 0.95)"; text = "#b45309";
    } else if (config.stampColor === "black") {
      stroke = "#18181b"; bg = "rgba(244, 244, 245, 0.95)"; text = "#18181b";
    }

    sCtx.fillStyle = bg;
    sCtx.strokeStyle = stroke;
    sCtx.lineWidth = 5;
    sCtx.beginPath();
    sCtx.roundRect(10, 10, 480, 280, 24);
    sCtx.fill();
    sCtx.stroke();

    sCtx.lineWidth = 2;
    sCtx.beginPath();
    sCtx.roundRect(20, 20, 460, 260, 18);
    sCtx.stroke();

    sCtx.fillStyle = text;
    sCtx.textAlign = "center";
    sCtx.font = "bold 24px sans-serif";
    sCtx.fillText("LNS CREATIVE DESIGN", 250, 65, 380);

    sCtx.lineWidth = 1.5;
    sCtx.beginPath();
    sCtx.moveTo(50, 85);
    sCtx.lineTo(450, 85);
    sCtx.stroke();

    sCtx.font = "bold 22px sans-serif";
    const combTxt = (config.stampText || "APROVADO & AUTENTICADO").toUpperCase();
    const combFormatted = combTxt.includes("★") ? combTxt : `★ ${combTxt} ★`;
    sCtx.fillText(combFormatted, 250, 135, 380);

    sCtx.font = "bold 20px monospace";
    sCtx.fillText(`NIF: ${config.companyNIF}`, 250, 185, 380);

    sCtx.font = "bold 16px sans-serif";
    sCtx.fillText(`CARIMBO OFICIAL • ${(config.stampLocation || "VIANA, LUANDA").toUpperCase()}`, 250, 235, 380);
  }

  ctx.drawImage(stampCanvas, 40 + stampXOff, 60 + stampYOff);

  // 2. Draw Signature Block
  const drawSignatureBlock = (img?: HTMLImageElement) => {
    const sigBaseX = 600 + sigXOff;
    const sigBaseY = 80 + sigYOff;

    if (img) {
      ctx.drawImage(img, sigBaseX + 120, sigBaseY - 20, 220, 110);
    } else {
      ctx.font = "bold italic 36px Georgia, serif";
      ctx.fillStyle = "#1e3a8a";
      ctx.textAlign = "center";
      ctx.fillText(config.signerName || "Lectícia Nicolaud da Silva", sigBaseX + 220, sigBaseY + 40);
    }

    ctx.strokeStyle = "#a1a1aa";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sigBaseX, sigBaseY + 110);
    ctx.lineTo(sigBaseX + 440, sigBaseY + 110);
    ctx.stroke();

    ctx.fillStyle = "#18181b";
    ctx.textAlign = "right";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(config.signerName || "Lectícia Nicolaud da Silva", sigBaseX + 440, sigBaseY + 145);

    ctx.fillStyle = "#52525b";
    ctx.font = "18px sans-serif";
    ctx.fillText(config.signerTitle || "Diretora Criativa & Founder — LNS Creative Design", sigBaseX + 440, sigBaseY + 175);

    ctx.fillStyle = "#a1a1aa";
    ctx.font = "bold 15px monospace";
    ctx.fillText(`Certificação: ${config.hash}`, sigBaseX + 440, sigBaseY + 205);

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `Carimbo_E_Assinatura_LNS_${config.companyNIF}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (config.signatureImgUrl && config.signatureImgUrl.startsWith("data:image/")) {
    const img = new Image();
    img.onload = () => drawSignatureBlock(img);
    img.onerror = () => drawSignatureBlock();
    img.src = config.signatureImgUrl;
  } else {
    drawSignatureBlock();
  }
}

/**
 * Renders the Official Rubber Stamp and Signature directly onto an HTMLCanvasElement
 */
export function renderSealAndSignatureToCanvas(
  canvas: HTMLCanvasElement,
  customConfig?: Partial<SealAndSignatureConfig>
): void {
  const config = { ...getDefaultSealConfig(), ...customConfig };

  canvas.width = 1100;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. Draw Stamp on Left
  const stampCanvas = document.createElement("canvas");
  stampCanvas.width = 500;
  stampCanvas.height = 300;
  const sCtx = stampCanvas.getContext("2d");
  if (sCtx) {
    let stroke = "#1e3a8a";
    let bg = "rgba(239, 246, 255, 0.95)";
    let text = "#1e3a8a";

    if (config.stampColor === "red") {
      stroke = "#991b1b"; bg = "rgba(254, 242, 242, 0.95)"; text = "#991b1b";
    } else if (config.stampColor === "emerald") {
      stroke = "#059669"; bg = "rgba(236, 253, 245, 0.95)"; text = "#047857";
    } else if (config.stampColor === "amber") {
      stroke = "#d97706"; bg = "rgba(254, 243, 199, 0.95)"; text = "#b45309";
    } else if (config.stampColor === "black") {
      stroke = "#18181b"; bg = "rgba(244, 244, 245, 0.95)"; text = "#18181b";
    }

    sCtx.fillStyle = bg;
    sCtx.strokeStyle = stroke;
    sCtx.lineWidth = 5;
    sCtx.beginPath();
    sCtx.roundRect(10, 10, 480, 280, 24);
    sCtx.fill();
    sCtx.stroke();

    sCtx.lineWidth = 2;
    sCtx.beginPath();
    sCtx.roundRect(20, 20, 460, 260, 18);
    sCtx.stroke();

    sCtx.fillStyle = text;
    sCtx.textAlign = "center";
    sCtx.font = "bold 24px sans-serif";
    sCtx.fillText("LNS CREATIVE DESIGN", 250, 65, 380);

    sCtx.lineWidth = 1.5;
    sCtx.beginPath();
    sCtx.moveTo(50, 85);
    sCtx.lineTo(450, 85);
    sCtx.stroke();

    sCtx.font = "bold 22px sans-serif";
    const combTxt = (config.stampText || "APROVADO & AUTENTICADO").toUpperCase();
    const combFormatted = combTxt.includes("★") ? combTxt : `★ ${combTxt} ★`;
    sCtx.fillText(combFormatted, 250, 135, 380);

    sCtx.font = "bold 20px monospace";
    sCtx.fillText(`NIF: ${config.companyNIF}`, 250, 185, 380);

    sCtx.font = "bold 16px sans-serif";
    sCtx.fillText(`CARIMBO OFICIAL • ${(config.stampLocation || "VIANA, LUANDA").toUpperCase()}`, 250, 235, 380);
  }

  ctx.drawImage(stampCanvas, 40, 60);

  // 2. Draw Signature Block
  const drawSignatureBlock = (img?: HTMLImageElement) => {
    const sigBaseX = 600;
    const sigBaseY = 80;

    if (img) {
      ctx.drawImage(img, sigBaseX + 120, sigBaseY - 20, 220, 110);
    } else {
      ctx.font = "bold italic 36px Georgia, serif";
      ctx.fillStyle = "#1e3a8a";
      ctx.textAlign = "center";
      ctx.fillText(config.signerName || "Lectícia Nicolaud", sigBaseX + 230, sigBaseY + 45, 400);
    }

    // Line
    ctx.strokeStyle = "#71717a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sigBaseX + 30, sigBaseY + 110);
    ctx.lineTo(sigBaseX + 430, sigBaseY + 110);
    ctx.stroke();

    // Signer name
    ctx.font = "bold 22px sans-serif";
    ctx.fillStyle = "#18181b";
    ctx.textAlign = "center";
    ctx.fillText(config.signerName || "Lectícia Nicolaud da Silva", sigBaseX + 230, sigBaseY + 145, 400);

    // Signer title
    ctx.font = "bold 18px sans-serif";
    ctx.fillStyle = "#52525b";
    ctx.textAlign = "center";
    ctx.fillText(config.signerTitle || "Diretora Criativa & Founder", sigBaseX + 230, sigBaseY + 180, 400);

    // Hash
    ctx.font = "bold 16px monospace";
    ctx.fillStyle = "#71717a";
    ctx.textAlign = "center";
    ctx.fillText(`Certificação: ${config.hash || "LNS-DSG-2026-X8Y9Z0"}`, sigBaseX + 230, sigBaseY + 225, 420);
  };

  if (config.signatureImgUrl && config.signatureImgUrl.startsWith("data:image/")) {
    const img = new Image();
    img.onload = () => drawSignatureBlock(img);
    img.onerror = () => drawSignatureBlock();
    img.src = config.signatureImgUrl;
  } else {
    drawSignatureBlock();
  }
}

/**
 * Generates an official PDF Certificate of Digital Authenticity containing the Seal & Signature
 */
export function exportSealCertificatePDF(customConfig?: Partial<SealAndSignatureConfig>): void {
  const config = { ...getDefaultSealConfig(), ...customConfig };
  const doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });

  // Top Dark Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, 210, 45, "F");

  // Draw Official LNS Icon Badge in Header
  doc.setFillColor(245, 158, 11);
  doc.roundedRect(15, 12, 8, 8, 1.5, 1.5, "F");
  doc.setTextColor(24, 24, 27);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("LNS", 19, 17.2, { align: "center" });

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("LNS CREATIVE DESIGN", 25, 18);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(251, 191, 36); // amber-400
  doc.text("CERTIFICADO OFICIAL DE AUTENTICIDADE DIGITAL & CARIMBO", 25, 26);

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(8);
  doc.text(`Lectícia Nicolaud da Silva (Empresária Singular) • NIF: ${config.companyNIF}`, 25, 33);
  doc.text(`Sede: ${config.stampLocation} • Luanda, Angola`, 25, 38);

  // Main Card Body
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(15, 55, 180, 160, 4, 4, "FD");

  // Title inside card
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text("COMPROVATIVO DE CARIMBO E ASSINATURA DIGITAL", 25, 70);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text("Este documento certifica a autenticidade da Assinatura Digital e Selo Oficial", 25, 77);
  doc.text("utilizados na emissão de Orçamentos, Faturas e Recibos da LNS Creative Design.", 25, 82);

  // Draw the actual Seal and Signature
  drawLNSOfficialSealAndSignature(doc, 25, 95, config, "budget");

  // Audit Info Box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(25, 140, 160, 60, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("DADOS DE CERTIFICAÇÃO E REGISTO FISCAL", 30, 150);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`• Titular da Marca: ${config.signerName}`, 30, 158);
  doc.text(`• Título / Função: ${config.signerTitle}`, 30, 165);
  doc.text(`• NIF da Empresa / Singular: ${config.companyNIF}`, 30, 172);
  doc.text(`• Localidade de Sede: ${config.stampLocation}`, 30, 179);

  doc.setFont("courier", "bold");
  doc.setFontSize(8);
  doc.setTextColor(13, 148, 136); // teal-600
  doc.text(`• HASH DE VALIDAÇÃO: ${config.hash}`, 30, 188);

  // Footer
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text("LNS Creative Design • WhatsApp: +244 945 915 082 • lecticianicolaud@gmail.com", 105, 280, { align: "center" });

  doc.save(`Certificado_Assinatura_LNS_${config.companyNIF}.pdf`);
}

/**
 * Generates a live Data URI string for Sample Invoice PDF preview
 */
export function generateSampleInvoicePDFDataUri(customConfig?: Partial<SealAndSignatureConfig>): string {
  const config = { ...getDefaultSealConfig(), ...customConfig };
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const subtotal = 150000;
  const taxAmount = 0;
  const totalPayable = subtotal;

  // Dark Top Header
  doc.setFillColor(24, 24, 27);
  doc.rect(0, 0, 210, 48, "F");

  // Amber Strip
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 46, 210, 2, "F");

  // Company Branding
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("LNS CREATIVE DESIGN", 14, 18);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(251, 191, 36);
  doc.text("Lectícia Nicolaud da Silva (Empresária em Nome Individual)", 14, 25);

  doc.setTextColor(161, 161, 170);
  doc.setFontSize(7.5);
  doc.text(`NIF: ${config.companyNIF || "5417089123"} (Empresa Singular) | Tel: +244 945 915 082`, 14, 31);
  doc.text(`Endereço: ${config.stampLocation || "Viana, Luanda, Angola"} | lecticianicolaud@gmail.com`, 14, 37);

  // Document Type Header Box
  doc.setFillColor(39, 39, 42);
  doc.roundedRect(125, 12, 71, 28, 2, 2, "F");
  doc.setDrawColor(245, 158, 11);
  doc.roundedRect(125, 12, 71, 28, 2, 2, "D");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(245, 158, 11);
  doc.text("FATURA DE DEMONSTRAÇÃO", 160, 21, { align: "center" });

  doc.setFont("courier", "bold");
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text("FT 2026/089", 160, 31, { align: "center" });

  // Dates section
  let y = 58;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, 182, 16, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text("DATA DE EMISSÃO:", 20, y + 10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(15, 23, 42);
  doc.text("26/07/2026", 55, y + 10);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(71, 85, 105);
  doc.text("DATA DE VENCIMENTO:", 110, y + 10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(180, 83, 9);
  doc.text("10/08/2026", 152, y + 10);

  // Client Fiscal Details Card
  y += 22;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, 182, 32, 2, 2, "FD");

  doc.setFillColor(24, 24, 27);
  doc.rect(14, y, 182, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("DADOS DO CLIENTE / CONTRIBUINTE", 18, y + 5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text("Nome / Razão Social:", 20, y + 15);
  doc.setFont("helvetica", "normal");
  doc.text("Cliente Exemplo de Demonstração", 60, y + 15);

  doc.setFont("helvetica", "bold");
  doc.text("NIF:", 20, y + 22);
  doc.setFont("helvetica", "normal");
  doc.text("5001234567 (Consumidor Final)", 60, y + 22);

  doc.setFont("helvetica", "bold");
  doc.text("Endereço Fiscal:", 20, y + 28);
  doc.setFont("helvetica", "normal");
  doc.text("Avenida 4 de Fevereiro, Luanda", 60, y + 28);

  // Items Table
  y += 38;
  doc.setFillColor(24, 24, 27);
  doc.rect(14, y, 182, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("DESCRIÇÃO DO SERVIÇO", 18, y + 5.5);
  doc.text("QTD", 115, y + 5.5, { align: "center" });
  doc.text("PREÇO UNIT.", 145, y + 5.5, { align: "right" });
  doc.text("TOTAL (Kz)", 190, y + 5.5, { align: "right" });

  // Item Row
  y += 8;
  doc.setFillColor(255, 255, 255);
  doc.rect(14, y, 182, 14, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("Serviço de Identidade Visual & Branding", 18, y + 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Criação de logotipo, manual de marca e design corporativo", 18, y + 10.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("1", 115, y + 7, { align: "center" });
  doc.text("150.000 Kz", 145, y + 7, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.text("150.000 Kz", 190, y + 7, { align: "right" });

  // Summary & Totals Box
  y += 20;
  const totalsWidth = 90;
  const totalsX = 106;

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(totalsX, y, totalsWidth, 38, 2, 2, "FD");

  let totalY = y + 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text("Subtotal:", totalsX + 6, totalY);
  doc.text("150.000 Kz", totalsX + totalsWidth - 6, totalY, { align: "right" });

  totalY += 6;
  doc.text("IVA (0% - Isento):", totalsX + 6, totalY);
  doc.text("0 Kz", totalsX + totalsWidth - 6, totalY, { align: "right" });

  totalY += 9;
  doc.setFillColor(245, 158, 11);
  doc.rect(totalsX + 4, totalY - 5, totalsWidth - 8, 10, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(24, 24, 27);
  doc.text("TOTAL A PAGAR:", totalsX + 8, totalY + 1.5);
  doc.text("150.000 Kz", totalsX + totalsWidth - 8, totalY + 1.5, { align: "right" });

  // Tax exemption note box on left
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(252, 211, 77);
  doc.roundedRect(14, y, 86, 38, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(146, 64, 14);
  doc.text("ENQUADRAMENTO FISCAL DO IVA:", 18, y + 8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(180, 83, 9);
  doc.text("Isento nos termos do artigo 12.º do CIVA (Código do Imposto sobre o Valor Acrescentado de Angola).", 18, y + 15, { maxWidth: 78 });

  // Bank Coordinates Box
  y += 44;
  doc.setFillColor(24, 24, 27);
  doc.roundedRect(14, y, 182, 26, 2, 2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(245, 158, 11);
  doc.text("MÉTODOS DE PAGAMENTO (TRANSFERÊNCIA BANCÁRIA & MULTICAIXA EXPRESS)", 20, y + 7);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text("Titular: Lectícia Nicolaud da Silva | Tel. Express: +244 945 915 082", 20, y + 13);

  doc.setFont("courier", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(251, 191, 36);
  doc.text("IBAN: AO06.0040.0000.9459.1508.1013.4 | Express: +244 945 915 082", 20, y + 20);

  // Signature Section (Pushed cleanly lower down)
  y += 35;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text("Emitido por (Assinatura / Carimbo Digital):", 115, y);

  drawLNSOfficialSealAndSignature(
    doc,
    115,
    y + 3,
    config,
    "invoice"
  );

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 180, 180);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.2);
  doc.line(14, 280, 196, 280);

  doc.text(`LNS Creative Design • WhatsApp: +244 945 915 082 • ${config.stampLocation}`, 14, 285);
  doc.text("Documento gerado pelo Portal LNS Admin", 196, 285, { align: "right" });

  return doc.output("datauristring");
}

/**
 * Generates a live Data URI string for Sample Budget PDF preview
 */
export function generateSampleBudgetPDFDataUri(customConfig?: Partial<SealAndSignatureConfig>): string {
  const config = { ...getDefaultSealConfig(), ...customConfig };
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // Dark Top Header
  doc.setFillColor(24, 24, 27);
  doc.rect(0, 0, 210, 48, "F");

  // Gold Strip
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 46, 210, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("LNS CREATIVE DESIGN", 14, 18);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(251, 191, 36);
  doc.text("Lectícia Nicolaud da Silva (Empresária em Nome Individual)", 14, 25);

  doc.setTextColor(161, 161, 170);
  doc.setFontSize(7.5);
  doc.text(`NIF: ${config.companyNIF || "5417089123"} | Tel: +244 945 915 082`, 14, 31);
  doc.text(`Endereço: ${config.stampLocation} | lecticianicolaud@gmail.com`, 14, 37);

  // Header Title
  doc.setFillColor(39, 39, 42);
  doc.roundedRect(125, 12, 71, 28, 2, 2, "F");
  doc.setDrawColor(245, 158, 11);
  doc.roundedRect(125, 12, 71, 28, 2, 2, "D");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(245, 158, 11);
  doc.text("RESUMO DE ORÇAMENTO", 160, 21, { align: "center" });

  doc.setFont("courier", "bold");
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text("REF: ORÇ-2026/042", 160, 31, { align: "center" });

  // Client Details
  let y = 58;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, 182, 38, 2, 2, "FD");

  doc.setFillColor(24, 24, 27);
  doc.rect(14, y, 182, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("DADOS DA SOLICITAÇÃO DE ORÇAMENTO", 18, y + 5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text("Cliente / Requerente:", 20, y + 15);
  doc.setFont("helvetica", "normal");
  doc.text("Lectícia Nicolau da Silva", 65, y + 15);

  doc.setFont("helvetica", "bold");
  doc.text("Serviço Solicitado:", 20, y + 23);
  doc.setFont("helvetica", "normal");
  doc.text("Design de Identidade Visual & Redes Sociais", 65, y + 23);

  doc.setFont("helvetica", "bold");
  doc.text("Data de Registo:", 20, y + 31);
  doc.setFont("helvetica", "normal");
  doc.text("26 de Julho de 2026", 65, y + 31);

  // Specifications
  y += 45;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text("ESPECIFICAÇÕES DO PROJETO & RESUMO:", 14, y);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y + 4, 182, 45, 2, 2, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text("Projeto focado na criação de uma marca sofisticada e moderna, incluindo desenvolvimento de logótipo vectorial, paleta de cores institucional, tipografias de destaque e modelos de artes para redes sociais.", 18, y + 12, { maxWidth: 174 });

  // Estimated Value Box
  y += 56;
  doc.setFillColor(24, 24, 27);
  doc.roundedRect(14, y, 182, 24, 2, 2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(245, 158, 11);
  doc.text("ESTIMATIVA DE INVESTIMENTO INICIAL", 20, y + 9);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(212, 212, 216);
  doc.text("Valor de referência com base nos requisitos indicados pelo cliente.", 20, y + 16);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(245, 158, 11);
  doc.text("180.000 Kz", 190, y + 15, { align: "right" });

  // Notes & Signatures
  y += 32;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(24, 24, 27);
  doc.text("NOTAS IMPORTANTES & PRÓXIMOS PASSOS:", 14, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);

  const n1 = doc.splitTextToSize("1. Esta estimativa é preliminar e não constitui proposta vinculativa.", 90);
  const n2 = doc.splitTextToSize("2. O valor final será confirmado após reunião de alinhamento.", 90);
  const n3 = doc.splitTextToSize("3. Pedidos aprovados têm início prioritário no nosso cronograma.", 90);

  let ny = y + 4.5;
  doc.text(n1, 14, ny);
  ny += n1.length * 3.5 + 1;
  doc.text(n2, 14, ny);
  ny += n2.length * 3.5 + 1;
  doc.text(n3, 14, ny);

  // Digital Signature & Carimbo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text("Assinatura Digital / Carimbo Oficial:", 115, y);

  drawLNSOfficialSealAndSignature(
    doc,
    115,
    y + 3,
    config,
    "budget"
  );

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 180, 180);
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 280, 196, 280);

  doc.text(`LNS Creative Design • WhatsApp: +244 945 915 082 • ${config.stampLocation}`, 14, 285);
  doc.text("Documento gerado pelo Portal LNS Admin", 196, 285, { align: "right" });

  return doc.output("datauristring");
}

/**
 * Generates an official Budget (Folha de Orçamento) jsPDF document
 * includes full Graphic Printing details when requested by the client.
 */
export function generateBudgetPDFDocument(b: BudgetRequest, customConfig?: Partial<SealAndSignatureConfig>): jsPDF {
  const config = { ...getDefaultSealConfig(), ...customConfig };
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const primaryDark = [24, 24, 27];
  const primaryAmber = [245, 158, 11];
  const textColorDark = [15, 15, 15];
  const textColorMuted = [71, 85, 105];
  const borderLineColor = [220, 220, 220];
  const bgLight = [250, 250, 250];

  let yPos = 18;

  // 1. Top Bar
  doc.setFillColor(primaryDark[0], primaryDark[1], primaryDark[2]);
  doc.rect(0, 0, 210, 8, "F");
  doc.setFillColor(primaryAmber[0], primaryAmber[1], primaryAmber[2]);
  doc.rect(0, 8, 210, 2, "F");

  // Logo Icon Badge
  doc.setFillColor(primaryAmber[0], primaryAmber[1], primaryAmber[2]);
  doc.roundedRect(14, yPos - 6, 8, 8, 1.5, 1.5, "F");
  doc.setTextColor(24, 24, 27);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("LNS", 18, yPos - 0.8, { align: "center" });

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
  doc.text("LNS CREATIVE DESIGN", 24, yPos);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(115, 115, 115);
  doc.text("Design de Logotipos • Identidade Visual • Design Gráfico de Alta Qualidade", 24, yPos + 4.5);

  // Document Title Right
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(primaryDark[0], primaryDark[1], primaryDark[2]);
  doc.text("PROPOSTA DE PEDIDO DE ORÇAMENTO", 196, yPos, { align: "right" });

  const budgetNum = b.budgetNumber ? `Nº ${b.budgetNumber}` : "Nº [PENDENTE]";
  doc.setFont("courier", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(primaryAmber[0], primaryAmber[1], primaryAmber[2]);
  doc.text(budgetNum, 196, yPos + 5, { align: "right" });

  // Divider
  doc.setDrawColor(borderLineColor[0], borderLineColor[1], borderLineColor[2]);
  doc.setLineWidth(0.4);
  doc.line(14, yPos + 8, 196, yPos + 8);

  yPos += 14;

  // 2. Grid Cards (Client + Request Info)
  const colWidth = 88;
  const cardHeight = 42;

  // Card 1: Client Card
  doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
  doc.setDrawColor(220, 220, 220);
  doc.rect(14, yPos, colWidth, cardHeight, "F");
  doc.rect(14, yPos, colWidth, cardHeight, "S");

  doc.setFillColor(primaryDark[0], primaryDark[1], primaryDark[2]);
  doc.rect(14, yPos, colWidth, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("DADOS DO CLIENTE", 18, yPos + 4.8);

  doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("Nome do Cliente:", 18, yPos + 13);
  doc.setFont("helvetica", "normal");
  doc.text(b.name || "N/A", 18, yPos + 17);

  doc.setFont("helvetica", "bold");
  doc.text(`Contacto (${b.contactType || "Canal"}):`, 18, yPos + 25);
  doc.setFont("helvetica", "normal");
  doc.text(b.contactVal || "N/A", 18, yPos + 29);

  if (b.nif) {
    doc.setFont("helvetica", "bold");
    doc.text("NIF:", 18, yPos + 35);
    doc.setFont("helvetica", "normal");
    doc.text(b.nif, 30, yPos + 35);
  }

  // Card 2: Request Card
  doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
  doc.rect(108, yPos, colWidth, cardHeight, "F");
  doc.rect(108, yPos, colWidth, cardHeight, "S");

  doc.setFillColor(primaryAmber[0], primaryAmber[1], primaryAmber[2]);
  doc.rect(108, yPos, colWidth, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(24, 24, 27);
  doc.text("INFORMAÇÕES DO PEDIDO", 112, yPos + 4.8);

  doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("Tipo de Serviço:", 112, yPos + 13);
  doc.setFont("helvetica", "normal");
  doc.text(b.projectType || "N/A", 112, yPos + 17);

  doc.setFont("helvetica", "bold");
  doc.text("Data de Entrada:", 112, yPos + 25);
  doc.setFont("helvetica", "normal");
  doc.text(b.date || "N/A", 112, yPos + 29);

  doc.setFont("helvetica", "bold");
  doc.text("Estado Atual:", 112, yPos + 35);
  if (b.status === "Aprovado") doc.setTextColor(16, 124, 65);
  else if (b.status === "Pendente") doc.setTextColor(180, 100, 10);
  else if (b.status === "Enviado") doc.setTextColor(14, 116, 144);
  else doc.setTextColor(185, 28, 28);
  doc.text(b.status || "Pendente", 138, yPos + 35);

  yPos += cardHeight + 8;

  // 3. Briefing Card
  const descLines = doc.splitTextToSize(b.description || "Nenhum briefing detalhado fornecido.", 174);
  const briefingBoxHeight = Math.max(38, 14 + (descLines.length * 4.2));

  doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
  doc.setDrawColor(220, 220, 220);
  doc.rect(14, yPos, 182, briefingBoxHeight, "F");
  doc.rect(14, yPos, 182, briefingBoxHeight, "S");

  doc.setFillColor(24, 24, 27);
  doc.rect(14, yPos, 182, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("BRIEFING E DETALHES TRANSMITIDOS PELO CLIENTE", 18, yPos + 4.8);

  doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(descLines, 18, yPos + 12.5);

  yPos += briefingBoxHeight + 8;

  // 4. IMPRESSÃO GRÁFICA FÍSICA SOLICITADA (SE SOLICITADA)
  const hasPrinting = b.hasPhysicalPrinting || !!b.printingMaterialType;
  const printingCost = hasPrinting ? Number(b.printingCost || 0) : 0;

  if (hasPrinting) {
    const printNotesText = b.printingNotes ? ` • Especificações: ${b.printingNotes}` : "";
    const printBoxHeight = b.printingNotes ? 32 : 24;

    doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
    doc.setDrawColor(245, 158, 11);
    doc.setLineWidth(0.5);
    doc.rect(14, yPos, 182, printBoxHeight, "F");
    doc.rect(14, yPos, 182, printBoxHeight, "S");

    // Header strip
    doc.setFillColor(245, 158, 11);
    doc.rect(14, yPos, 182, 6.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(24, 24, 27);
    doc.text("IMPRESSÃO GRÁFICA FÍSICA SOLICITADA (PARCERIA GRÁFICA OFICIAL)", 18, yPos + 4.5);

    // Content
    doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text("Material / Produto:", 18, yPos + 12);
    doc.setFont("helvetica", "normal");
    doc.text(b.printingMaterialType || "Material Impresso Gráfico", 52, yPos + 12);

    doc.setFont("helvetica", "bold");
    doc.text("Quantidade:", 18, yPos + 18);
    doc.setFont("helvetica", "normal");
    doc.text(`${b.printingQuantity || 100} unidades`, 52, yPos + 18);

    doc.setFont("helvetica", "bold");
    doc.text("Custo Impressão Gráfica:", 112, yPos + 12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(180, 83, 9);
    doc.text(`${printingCost.toLocaleString()} Kz`, 154, yPos + 12);

    if (b.printingNotes) {
      doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
      doc.setFont("helvetica", "bold");
      doc.text("Observações:", 18, yPos + 24);
      doc.setFont("helvetica", "normal");
      doc.text(b.printingNotes.substring(0, 85), 52, yPos + 24);
    }

    yPos += printBoxHeight + 8;
  }

  // 5. Total Investment Box
  const designCost = Number(b.budget || 0);
  const totalCost = designCost + printingCost;
  const pricingBoxHeight = hasPrinting ? 25 : 22;

  doc.setFillColor(24, 24, 27);
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.6);
  doc.rect(14, yPos, 182, pricingBoxHeight, "F");
  doc.rect(14, yPos, 182, pricingBoxHeight, "S");

  doc.setFillColor(245, 158, 11);
  doc.rect(14, yPos, 2, pricingBoxHeight, "F");

  doc.setTextColor(180, 180, 180);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("ESTIMATIVA DE INVESTIMENTO TOTAL", 20, yPos + 7.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(156, 163, 175);

  if (hasPrinting && printingCost > 0) {
    doc.text(`Design Criativo: ${designCost.toLocaleString()} Kz  +  Impressão Gráfica: ${printingCost.toLocaleString()} Kz`, 20, yPos + 13.5);
    doc.text("Valor global incluindo os custos da gráfica parceira oficial.", 20, yPos + 19);
  } else {
    doc.text("Este valor é uma estimativa de referência com base nas preferências submetidas.", 20, yPos + 14);
  }

  doc.setTextColor(245, 158, 11);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(`${totalCost.toLocaleString()} Kz`, 191, yPos + (hasPrinting ? 15 : 13), { align: "right" });

  yPos += pricingBoxHeight + 10;

  // 6. Disclaimer Notes & Signature
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(24, 24, 27);
  doc.text("NOTAS IMPORTANTES & PRÓXIMOS PASSOS:", 14, yPos);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(textColorMuted[0], textColorMuted[1], textColorMuted[2]);

  const note1 = "1. Esta estimativa é preliminar e não constitui proposta comercial vinculativa até formalização de contrato.";
  const note2 = "2. O valor final e prazos de entrega serão confirmados após reunião de alinhamento com a designer.";
  const note3 = "3. Materiais de impressão física são produzidos e verificados junto da gráfica parceira autorizada.";
  const note4 = "4. Pedidos aprovados têm início de execução prioritário no nosso cronograma semanal de trabalho.";

  const split1 = doc.splitTextToSize(note1, 92);
  const split2 = doc.splitTextToSize(note2, 92);
  const split3 = doc.splitTextToSize(note3, 92);
  const split4 = doc.splitTextToSize(note4, 92);

  let currNoteY = yPos + 4.5;
  doc.text(split1, 14, currNoteY);
  currNoteY += split1.length * 3.5 + 1;
  doc.text(split2, 14, currNoteY);
  currNoteY += split2.length * 3.5 + 1;
  doc.text(split3, 14, currNoteY);
  currNoteY += split3.length * 3.5 + 1;
  doc.text(split4, 14, currNoteY);

  // Digital Signature / Stamp
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text("Assinatura Digital / Carimbo Oficial:", 115, yPos);

  drawLNSOfficialSealAndSignature(
    doc,
    115,
    yPos + 3,
    config,
    "budget"
  );

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 180, 180);
  doc.setDrawColor(borderLineColor[0], borderLineColor[1], borderLineColor[2]);
  doc.setLineWidth(0.2);
  doc.line(14, 278, 196, 278);

  doc.text(`LNS Creative Design • WhatsApp Oficial: +244 945 915 082 • ${config.stampLocation}`, 14, 283);
  doc.text("Documento Oficial de Orçamento — LNS Portal", 196, 283, { align: "right" });

  return doc;
}

export function exportSingleBudgetPDF(b: BudgetRequest, customConfig?: Partial<SealAndSignatureConfig>): void {
  const doc = generateBudgetPDFDocument(b, customConfig);
  const safeClientName = (b.name || "Cliente").replace(/[^a-zA-Z0-9]/g, "_");
  const filename = `LNS_Orcamento_${b.budgetNumber || "PRE"}_${safeClientName}.pdf`;
  doc.save(filename);
}

/**
 * Generates an official Digital Contract PDF
 */
export function exportContractPDF(contract: any, customConfig?: Partial<SealAndSignatureConfig>): void {
  const dataUri = generateContractPDFDataUri(contract, customConfig);
  const link = document.createElement("a");
  link.href = dataUri;
  const safeName = (contract.clientName || "Cliente").replace(/[^a-zA-Z0-9]/g, "_");
  const safeNum = (contract.contractNumber || "CTR").replace(/[^a-zA-Z0-9]/g, "-");
  link.download = `Contrato_${safeNum}_${safeName}.pdf`;
  link.click();
}

/**
 * Generates a Data URI string for Digital Contract PDF preview
 */
export function generateContractPDFDataUri(contract: any, customConfig?: Partial<SealAndSignatureConfig>): string {
  const config = { ...getDefaultSealConfig(), ...customConfig };
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // Dark Top Header
  doc.setFillColor(24, 24, 27);
  doc.rect(0, 0, 210, 42, "F");

  // Amber Strip
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 40, 210, 2, "F");

  // Company Branding
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("LNS CREATIVE DESIGN", 14, 16);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(251, 191, 36);
  doc.text("Estúdio de Design Gráfico, Branding & Experiências Digitais", 14, 22);

  doc.setTextColor(161, 161, 170);
  doc.setFontSize(7.5);
  doc.text(`NIF: ${config.companyNIF || "5417089123"} | Tel / WhatsApp: +244 945 915 082`, 14, 28);
  doc.text(`Localização: ${config.stampLocation || "Viana, Luanda, Angola"} | lecticianicolaud@gmail.com`, 14, 34);

  // Document Badge Header Box
  doc.setFillColor(39, 39, 42);
  doc.roundedRect(120, 10, 76, 26, 2, 2, "F");
  doc.setDrawColor(245, 158, 11);
  doc.roundedRect(120, 10, 76, 26, 2, 2, "D");

  doc.setTextColor(245, 158, 11);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("CONTRATO DIGITAL", 158, 17, { align: "center" });

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(contract.contractNumber || "LNS-CTR-2026", 158, 24, { align: "center" });

  doc.setFontSize(7.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(161, 161, 170);
  doc.text(`Data: ${contract.createdAt ? new Date(contract.createdAt).toLocaleDateString("pt-PT") : new Date().toLocaleDateString("pt-PT")}`, 158, 30, { align: "center" });

  let y = 50;

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(24, 24, 27);
  doc.text("CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE DESIGN GRÁFICO", 105, y, { align: "center" });
  y += 8;

  // Partes contratantes box
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, 182, 34, 2, 2, "F");
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, 182, 34, 2, 2, "D");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(245, 158, 11);
  doc.text("CLÁUSULA 1ª — DAS PARTES CONTRATANTES", 18, y + 6);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text(`• CONTRATADA: ${contract.designerName || "LNS Creative Design"} | NIF: ${config.companyNIF || "5417089123"}`, 18, y + 12);
  doc.text(`• CONTRATANTE: ${contract.clientName}` + (contract.clientNif ? ` | NIF/BI: ${contract.clientNif}` : ""), 18, y + 18);
  doc.text(`  Contacto: ${contract.clientPhone || "N/A"}` + (contract.clientEmail ? ` | Email: ${contract.clientEmail}` : "") + (contract.clientAddress ? ` | Sede: ${contract.clientAddress}` : ""), 18, y + 24);

  y += 40;

  // Escopo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(24, 24, 27);
  doc.text("CLÁUSULA 2ª — DO OBJETO E ESCOPO DO PROJETO", 14, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  const scopeStr = `O presente contrato tem por objeto a prestação de serviços de design na modalidade "${contract.projectType || "Design Gráfico"}". Especificações e entregáveis: ${contract.projectScope || "Criação visual conforme especificações alinhadas."}`;
  const scopeText = doc.splitTextToSize(scopeStr, 182);
  doc.text(scopeText, 14, y);
  y += scopeText.length * 4 + 4;

  // Valor e Pagamento
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(24, 24, 27);
  doc.text("CLÁUSULA 3ª — DO PREÇO E CONDIÇÕES DE PAGAMENTO", 14, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const totalVal = Number(contract.totalValue || 0);
  const valStr = `${totalVal.toLocaleString("pt-PT")} Kz`;
  const downPct = Number(contract.downPaymentPercent || 50);
  const downValStr = `${((totalVal * downPct) / 100).toLocaleString("pt-PT")} Kz`;
  const payTermsStr = contract.paymentTerms || `Sinal de ${downPct}% (${downValStr}) no ato de assinatura do contrato e os restantes ${100 - downPct}% na entrega dos ficheiros finais.`;
  const payText = doc.splitTextToSize(`Pela execução dos serviços acordados, o CONTRATANTE pagará à CONTRATADA o valor total de ${valStr}. Condições: ${payTermsStr}`, 182);
  doc.text(payText, 14, y);
  y += payText.length * 4 + 4;

  // Prazos e Alterações
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(24, 24, 27);
  doc.text("CLÁUSULA 4ª — DOS PRAZOS E REVISÕES", 14, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const datesStr = `Data de Início: ${contract.startDate || "Após confirmação do sinal"} | Data Prevista de Entrega: ${contract.deliveryDate || "A definir"}.`;
  const revText = doc.splitTextToSize(`O projeto tem início mediante a receção do briefing e do comprovativo do sinal inicial. ${datesStr} Estão incluídas até ${contract.revisionLimit || 3} rodadas de alterações gratuitas dentro do escopo aprovado. Alterações extra serão orçadas separadamente.`, 182);
  doc.text(revText, 14, y);
  y += revText.length * 4 + 4;

  // Direitos autorais & Cláusulas Gerais
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(24, 24, 27);
  doc.text("CLÁUSULA 5ª — PROPRIEDADE INTELECTUAL E CONDIÇÕES GERAIS", 14, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const ipText = contract.clauses?.intellectualProperty || "Os direitos patrimoniais sobre as artes finais criadas serão transferidos ao CONTRATANTE após a liquidação integral do valor contratado.";
  const cancelText = contract.clauses?.cancellationPolicy || "Em caso de desistência por parte do CONTRATANTE após o início dos trabalhos, o valor do sinal inicial será mantido como compensação pelas horas de trabalho investidas.";
  const genText = doc.splitTextToSize(`${ipText} ${cancelText}`, 182);
  doc.text(genText, 14, y);
  y += genText.length * 4 + 8;

  // Signature Block
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y, 196, y);
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(24, 24, 27);
  doc.text("ASSINATURAS E AUTENTICAÇÃO DIGITAL", 14, y);
  y += 6;

  // Box 1: Contratada
  doc.setFillColor(250, 250, 250);
  doc.roundedRect(14, y, 88, 38, 2, 2, "F");
  doc.roundedRect(14, y, 88, 38, 2, 2, "D");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(245, 158, 11);
  doc.text("CONTRATADA (LNS CREATIVE DESIGN)", 18, y + 5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);
  doc.text(`Assinado por: Lectícia Nicolaud da Silva`, 18, y + 10);
  doc.text(`Status: ASSINADO E CARIMBADO`, 18, y + 15);

  drawLNSOfficialSealAndSignature(doc, 52, y + 16, config, "invoice");

  // Box 2: Contratante
  doc.setFillColor(250, 250, 250);
  doc.roundedRect(108, y, 88, 38, 2, 2, "F");
  doc.roundedRect(108, y, 88, 38, 2, 2, "D");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(245, 158, 11);
  doc.text("CONTRATANTE (CLIENTE)", 112, y + 5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);
  doc.text(`Nome: ${contract.clientName}`, 112, y + 10);
  doc.text(`Status: ${contract.clientSigned ? "ASSINADO DIGITALMENTE" : "PENDENTE DE ASSINATURA"}`, 112, y + 15);
  if (contract.clientSigned) {
    doc.text(`Data: ${contract.clientSignedAt ? new Date(contract.clientSignedAt).toLocaleString("pt-PT") : "Confirmado"}`, 112, y + 20);
    doc.setTextColor(5, 150, 105);
    doc.text(`✓ Autenticado via Portal LNS`, 112, y + 26);
  } else {
    doc.setTextColor(225, 29, 72);
    doc.text(`• Aguardando assinatura do cliente`, 112, y + 20);
  }

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(161, 161, 170);
  doc.line(14, 280, 196, 280);
  doc.text(`LNS Creative Design • Contrato ${contract.contractNumber || "LNS-CTR"} • Página 1 de 1`, 14, 285);
  doc.text("Autenticação via Hash Digital LNS Creative Design", 196, 285, { align: "right" });

  return doc.output("datauristring");
}



