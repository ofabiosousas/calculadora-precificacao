# PrecificaPro — Calculadora de Precificação e Margem

Calculadora web responsiva de precificação por dentro, margem líquida e divisão entre caixa da empresa e sócios, voltada para projetos de marketing digital, audiovisual e serviços criativos.

### 🔗 Acessar a Calculadora Online
👉 **[https://ofabiosousas.github.io/calculadora-precificacao/](https://ofabiosousas.github.io/calculadora-precificacao/)**

---

## Principais Funcionalidades

- **Modo de Projeto**: alternância entre **Contrato Recorrente (Mensal)** e **Projeto Avulso**, com identificação do cliente/projeto.
- **Custos, Tempo e Tributação**:
  - Cálculo de horas estimadas × custo/hora base.
  - Lista dinâmica de custos diretos com atalhos rápidos (Deslocamento, Equipamento, Freelancer, Softwares, Anúncios).
  - Regime tributário por **alíquota percentual (%)** ou **valor fixo mensal diluído (MEI)**.
- **Precificação por Dentro e Margem Real**:
  - Cálculo por **Margem Desejada (%)** usando `Preço = Custos Totais / (1 - (Imposto% + Margem%))` ou simulação por **Preço Fechado (R$)**.
  - Alertas visuais para soma de `Imposto% + Margem% >= 100%`, prejuízo operacional ou margem líquida abaixo de `20%`.
- **Divisão de Caixa e Sócios**: controle deslizante para **Caixa da Empresa (%)** vs **Distribuição aos Sócios (%)** e cálculo individual por número de sócios.
- **Dashboard e Exportações**:
  - Cards em tempo real, gráfico de rosca + barra segmentada da composição do preço final.
  - Histórico comparativo salvo em `localStorage`.
  - **Copiar Resumo** pronto para WhatsApp/Notion e **Exportar PDF** com layout limpo de impressão.
  - **100% offline**: o arquivo `index.html` contém todo o CSS e JavaScript embutidos, sem dependências externas.
