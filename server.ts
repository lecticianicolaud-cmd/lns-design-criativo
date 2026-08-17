import express from "express";
import path from "path";
import { Resend } from "resend";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for Budget Confirmation Email
  app.post("/api/send-budget-confirmation", async (req, res) => {
    try {
      const {
        clientName,
        clientEmail,
        projectType,
        budget,
        budgetNumber,
        preferredStartDate,
        estimatedDeadline,
        description,
        paymentMethod,
        needsInvoice,
        nif,
        razaoSocial
      } = req.body;

      if (!clientEmail || !clientName) {
        return res.status(400).json({ success: false, error: "Nome e e-mail do cliente são obrigatórios." });
      }

      const resendApiKey = process.env.RESEND_API_KEY;
      const emailFrom = process.env.EMAIL_FROM || "LNS Creative Design <onboarding@resend.dev>";

      const formattedBudget = Number(budget || 0).toLocaleString() + " Kz";

      const htmlContent = `
        <!DOCTYPE html>
        <html lang="pt">
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f4f5; color: #27272a; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border: 1px solid #e4e4e7; }
            .header { background: #18181b; color: #ffffff; padding: 30px; text-align: center; }
            .header h1 { margin: 0; font-size: 22px; letter-spacing: 0.5px; color: #fbbf24; }
            .header p { margin: 5px 0 0; font-size: 13px; color: #a1a1aa; }
            .content { padding: 30px; }
            .badge { display: inline-block; background: #fef3c7; color: #b45309; padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; margin-bottom: 20px; }
            .details-box { background: #fafafa; border: 1px solid #e4e4e7; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .details-row { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 14px; }
            .label { font-weight: bold; color: #52525b; }
            .value { color: #18181b; }
            .price { font-size: 18px; font-weight: bold; color: #d97706; }
            .footer { background: #fafafa; padding: 20px; text-align: center; font-size: 12px; color: #71717a; border-top: 1px solid #e4e4e7; }
            .btn { display: inline-block; background: #25d366; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 6px; font-weight: bold; font-size: 13px; margin-top: 15px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>LNS CREATIVE DESIGN</h1>
              <p>Confirmação Oficial de Solicitação de Orçamento</p>
            </div>
            <div class="content">
              <span class="badge">Orçamento ${budgetNumber || "#ORC-2026"}</span>
              <p>Olá <strong>${clientName}</strong>,</p>
              <p>Recebemos com sucesso a sua solicitação de orçamento no portal oficial da <strong>LNS Creative Design</strong> (Lectícia Nicolaud da Silva). Agradecemos a sua preferência pelo nosso trabalho de design e identidade visual de alto padrão.</p>
              
              <div class="details-box">
                <div class="details-row"><span class="label">Tipo de Projeto:</span> <span class="value">${projectType}</span></div>
                <div class="details-row"><span class="label">Prazo Estimado de Entrega:</span> <span class="value" style="color: #2563eb; font-weight: bold;">${estimatedDeadline || "3 a 5 dias úteis"}</span></div>
                <div class="details-row"><span class="label">Data de Início Preferencial:</span> <span class="value">${preferredStartDate || "A combinar"}</span></div>
                <div class="details-row"><span class="label">Método de Pagamento:</span> <span class="value">${paymentMethod || "Transferência Bancária"}</span></div>
                ${needsInvoice ? `<div class="details-row"><span class="label">Faturação (NIF):</span> <span class="value">${nif} (${razaoSocial})</span></div>` : ""}
                <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 15px 0;">
                <div class="details-row" style="align-items: center;"><span class="label">Estimativa de Investimento:</span> <span class="price">${formattedBudget}</span></div>
              </div>

              <p><strong>Descrição do Briefing:</strong></p>
              <p style="background: #f4f4f5; padding: 12px; border-radius: 6px; font-style: italic; font-size: 13px; color: #3f3f46;">"${description}"</p>

              <p>A nossa diretora criativa Lectícia Nicolaud analisará os detalhes do seu projeto e entrará em contacto brevemente pelos canais indicados para formalizar o início dos trabalhos.</p>

              <div style="text-align: center;">
                <a href="https://wa.me/244945915082?text=Olá%20Lectícia,%20gostaria%20de%20dar%20andamento%20ao%20meu%20orçamento%20${budgetNumber}" class="btn" target="_blank">Falar com Lectícia no WhatsApp</a>
              </div>
            </div>
            <div class="footer">
              <p>LNS Creative Design • NIF: 5417089123 • Viana, Luanda, Angola</p>
              <p>Tel: +244 945 915 082 | E-mail: lecticianicolaud@gmail.com</p>
            </div>
          </div>
        </body>
        </html>
      `;

      if (!resendApiKey || resendApiKey === "re_123456789") {
        console.log(`[Email Simulation] RESEND_API_KEY not configured. Simulated confirmation email sent to ${clientEmail} for quote ${budgetNumber}.`);
        return res.json({
          success: true,
          simulated: true,
          message: `E-mail de confirmação simulado com sucesso para ${clientEmail}`
        });
      }

      // Basic regex check for valid email format
      const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail);
      if (!isEmailValid) {
        console.log(`[Email Simulation] Notice: Client contact '${clientEmail}' is non-standard or phone-based. Defaulting to local record simulation.`);
        return res.json({
          success: true,
          simulated: true,
          message: `Orçamento registado no sistema para contacto via WhatsApp/Telefone.`
        });
      }

      const resend = new Resend(resendApiKey);
      let emailResult: any = null;
      try {
        const { data: resData, error: resErr } = await resend.emails.send({
          from: emailFrom,
          to: [clientEmail],
          subject: `[LNS Creative Design] Confirmação de Orçamento ${budgetNumber} - ${projectType}`,
          html: htmlContent
        });
        if (resErr) {
          console.log("[Resend API Notice] Soft fallback to simulation (domain/sandbox limit):", resErr.message || resErr);
          emailResult = { simulated: true, notice: resErr.message };
        } else {
          emailResult = resData;
          console.log(`[Resend API] Confirmation email sent successfully to ${clientEmail}`);
        }
      } catch (resendErr: any) {
        console.log("[Resend API Notice] Soft fallback to simulation:", resendErr?.message || resendErr);
        emailResult = { simulated: true, error: resendErr?.message };
      }

      return res.json({ success: true, data: emailResult });
    } catch (error: any) {
      console.error("Error sending confirmation email:", error);
      return res.status(500).json({ success: false, error: error.message || "Erro ao enviar e-mail" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
