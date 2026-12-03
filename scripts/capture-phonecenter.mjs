// Captura em HD as seções reais da página pública app.phonecenter.tech/assinar.
// Uso: node scripts/capture-phonecenter.mjs <prefixo> <largura> <altura> <dpr>
//   ex: node scripts/capture-phonecenter.mjs sec 1440 900 2
// Requer Google Chrome instalado e playwright-core (npm i -D playwright-core).
import { chromium } from 'playwright-core';
const OUT = 'C:/Users/Ivan/DESENV/mediaeditor/public/brands/phonecenter/screens_hd';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const [prefix, w, h, dpr] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5]];
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, locale: 'pt-BR' });
const page = await ctx.newPage();
await page.goto('https://app.phonecenter.tech/assinar', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(2500);
await page.getByText('Pular animação e ir para a assinatura').click();
await page.waitForTimeout(3000);
const secoes = {
  hero: 'Pare de perder vendas',
  passos: 'Do cadastro ao relatório',
  bot: 'O cliente pergunta',
  caderno: 'Caderno e planilha',
  planos: 'Planos para qualquer tamanho',
  migracao: 'Trazemos seu estoque',
  erp: 'Não é um ERP',
  cadastro: 'Crie o acesso da sua loja',
};
for (const [nome, texto] of Object.entries(secoes)) {
  const heading = page.locator('h1,h2,h3', { hasText: texto }).filter({ visible: true }).first();
  const sec = heading.locator('xpath=ancestor::section[1]');
  const alvo = (await sec.count()) ? sec : heading.locator('xpath=../..');
  await heading.evaluate(e => e.scrollIntoView({block:'center'}));
  await page.waitForTimeout(1500);
  
  // slow pass through the section to trigger reveal animations
  const box = await alvo.boundingBox();
  for (let k = 0; k < 4; k++) { await page.mouse.wheel(0, (box?.height || 600) / 6); await page.waitForTimeout(350); }
  await heading.evaluate(e => e.scrollIntoView({block:'start'}));
  await page.waitForTimeout(2500);
  await alvo.screenshot({ path: `${OUT}/${prefix}_${nome}.png` });
  console.log(nome, box && Math.round(box.height));
}
await browser.close();
