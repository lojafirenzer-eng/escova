export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Algo deu errado | Candy Brush</title>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fbfbfd; color: #0f172a; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 24px; }
    .card { max-width: 460px; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; text-align: center; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.06); }
    h1 { font-size: 22px; margin: 0 0 10px; color: #963f68; }
    p { font-size: 15px; line-height: 1.5; color: #475569; margin: 0 0 24px; }
    a { display: inline-block; background: #963f68; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; font-size: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Não foi possível carregar esta página</h1>
    <p>Ocorreu uma instabilidade temporária ao processar sua solicitação. Tente novamente em instantes.</p>
    <a href="/">Voltar para a Candy Brush</a>
  </div>
</body>
</html>`;
}
