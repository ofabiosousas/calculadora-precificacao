/* ==========================================================================
   PrecificaPro — Calculadora de Precificação e Margem (Vanilla JS)
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_HISTORY_KEY = 'precificapro_history_v1';
  const STORAGE_DRAFT_KEY = 'precificapro_draft_v1';

  // Formatters (pt-BR)
  const currencyFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const percentFormatter = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  const decimalFormatter = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const formatBRL = (value) => {
    const safe = Number.isFinite(value) ? value : 0;
    return currencyFormatter.format(safe);
  };

  const formatPct = (value) => {
    const safe = Number.isFinite(value) ? value : 0;
    return `${percentFormatter.format(safe)}%`;
  };

  const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  // Default state
  const createDefaultState = () => ({
    projectMode: 'recorrente', // 'recorrente' | 'avulso'
    projectName: 'Gestão de Conteúdo & Tráfego — Cliente Exemplo',
    hours: 16,
    hourlyRate: 55,
    directCosts: [
      { id: uid(), name: 'Softwares & Licenças (Adobe / IA)', value: 120 },
      { id: uid(), name: 'Deslocamento / Captação', value: 100 },
    ],
    taxMode: 'percent', // 'percent' | 'fixed'
    taxPercent: 6,
    taxFixedMonthly: 80.9,
    taxFixedProjects: 4,
    pricingMode: 'margin', // 'margin' | 'fixed'
    desiredMargin: 35,
    closedPrice: 2500,
    reservePercent: 40,
    partnersCount: 2,
  });

  // App state
  let state = loadDraft() || createDefaultState();
  let historyItems = loadHistory();
  let lastResult = null;
  let toastTimeout = null;

  // DOM References
  const el = {
    alertContainer: document.getElementById('alert-container'),
    modeRecorrente: document.getElementById('mode-recorrente'),
    modeAvulso: document.getElementById('mode-avulso'),
    projectName: document.getElementById('project-name'),
    hoursPeriodLabel: document.getElementById('hours-period-label'),
    hoursInput: document.getElementById('hours-input'),
    hourlyRateInput: document.getElementById('hourly-rate-input'),
    laborSubtotal: document.getElementById('labor-subtotal'),
    directCostsList: document.getElementById('direct-costs-list'),
    directCostsSubtotal: document.getElementById('direct-costs-subtotal'),
    btnAddCost: document.getElementById('btn-add-cost'),

    taxModePercent: document.getElementById('tax-mode-percent'),
    taxModeFixed: document.getElementById('tax-mode-fixed'),
    taxPercentGroup: document.getElementById('tax-percent-group'),
    taxFixedGroup: document.getElementById('tax-fixed-group'),
    taxPercentInput: document.getElementById('tax-percent-input'),
    taxFixedMonthly: document.getElementById('tax-fixed-monthly'),
    taxFixedProjects: document.getElementById('tax-fixed-projects'),
    taxDilutedPreview: document.getElementById('tax-diluted-preview'),

    pricingModeMargin: document.getElementById('pricing-mode-margin'),
    pricingModeFixed: document.getElementById('pricing-mode-fixed'),
    pricingMarginGroup: document.getElementById('pricing-margin-group'),
    pricingFixedGroup: document.getElementById('pricing-fixed-group'),
    desiredMarginSlider: document.getElementById('desired-margin-slider'),
    desiredMarginInput: document.getElementById('desired-margin-input'),
    divisorDisplay: document.getElementById('divisor-display'),
    markupDisplay: document.getElementById('markup-display'),
    closedPriceInput: document.getElementById('closed-price-input'),

    reserveSlider: document.getElementById('reserve-slider'),
    reservePercentLabel: document.getElementById('reserve-percent-label'),
    partnersPercentLabel: document.getElementById('partners-percent-label'),
    splitBarReserve: document.getElementById('split-bar-reserve'),
    splitBarPartners: document.getElementById('split-bar-partners'),
    partnersCountInput: document.getElementById('partners-count-input'),
    btnPartnersDec: document.getElementById('btn-partners-dec'),
    btnPartnersInc: document.getElementById('btn-partners-inc'),

    heroCard: document.querySelector('.hero-card'),
    dashboardModeBadge: document.getElementById('dashboard-mode-badge'),
    dashboardHealthBadge: document.getElementById('dashboard-health-badge'),
    dashboardProjectTitle: document.getElementById('dashboard-project-title'),
    kpiEffectiveHourly: document.getElementById('kpi-effective-hourly'),
    kpiPriceLabel: document.getElementById('kpi-price-label'),
    kpiFinalPrice: document.getElementById('kpi-final-price'),
    kpiPriceSuffix: document.getElementById('kpi-price-suffix'),

    kpiTotalCost: document.getElementById('kpi-total-cost'),
    kpiCostPct: document.getElementById('kpi-cost-pct'),
    kpiCostBreakdown: document.getElementById('kpi-cost-breakdown'),
    kpiTaxValue: document.getElementById('kpi-tax-value'),
    kpiTaxPct: document.getElementById('kpi-tax-pct'),
    kpiTaxDesc: document.getElementById('kpi-tax-desc'),
    kpiNetProfit: document.getElementById('kpi-net-profit'),
    kpiMarginPct: document.getElementById('kpi-margin-pct'),
    kpiProfitDesc: document.getElementById('kpi-profit-desc'),
    kpiReservePct: document.getElementById('kpi-reserve-pct'),
    kpiReserveValue: document.getElementById('kpi-reserve-value'),
    kpiPartnersBadge: document.getElementById('kpi-partners-badge'),
    kpiPerPartner: document.getElementById('kpi-per-partner'),
    kpiPartnersTotalDesc: document.getElementById('kpi-partners-total-desc'),

    donutSegments: document.getElementById('donut-segments'),
    donutCenterMargin: document.getElementById('donut-center-margin'),
    donutCenterSub: document.getElementById('donut-center-sub'),
    chartLegend: document.getElementById('chart-legend'),
    chartTotalBadge: document.getElementById('chart-total-badge'),
    segmentedBar: document.getElementById('segmented-bar'),

    btnReset: document.getElementById('btn-reset'),
    btnSaveSim: document.getElementById('btn-save-sim'),
    btnSaveSimSecondary: document.getElementById('btn-save-sim-secondary'),
    btnSaveFromDrawer: document.getElementById('btn-save-from-drawer'),
    btnCopySummary: document.getElementById('btn-copy-summary'),
    btnExportPdf: document.getElementById('btn-export-pdf'),

    btnToggleHistory: document.getElementById('btn-toggle-history'),
    btnCloseHistory: document.getElementById('btn-close-history'),
    btnClearHistory: document.getElementById('btn-clear-history'),
    historyOverlay: document.getElementById('history-overlay'),
    historyDrawer: document.getElementById('history-drawer'),
    historyBadge: document.getElementById('history-badge'),
    historyCurrentRef: document.getElementById('history-current-ref'),
    historyList: document.getElementById('history-list'),

    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message'),
    printSheet: document.getElementById('print-sheet'),
  };

  /* ========================================================================
     Storage Helpers
     ======================================================================== */
  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return {
        ...createDefaultState(),
        ...parsed,
        directCosts: Array.isArray(parsed.directCosts) ? parsed.directCosts : [],
      };
    } catch {
      return null;
    }
  }

  function saveDraft() {
    try {
      localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function persistHistory() {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(historyItems));
    } catch {
      // Ignore storage quota errors
    }
  }

  /* ========================================================================
     Core Pricing Calculation Engine (Formação de Preço Por Dentro)
     ======================================================================== */
  function calculate(s) {
    const hours = Math.max(0, Number(s.hours) || 0);
    const hourlyRate = Math.max(0, Number(s.hourlyRate) || 0);
    const laborCost = hours * hourlyRate;

    const directCostTotal = s.directCosts.reduce((sum, item) => {
      return sum + Math.max(0, Number(item.value) || 0);
    }, 0);

    const totalCosts = laborCost + directCostTotal;

    const taxPercent = Math.max(0, Number(s.taxPercent) || 0);
    const taxFixedMonthly = Math.max(0, Number(s.taxFixedMonthly) || 0);
    const taxFixedProjects = Math.max(1, Math.floor(Number(s.taxFixedProjects) || 1));
    const dilutedFixedTax = s.taxMode === 'fixed' ? taxFixedMonthly / taxFixedProjects : 0;
    const taxRate = s.taxMode === 'percent' ? taxPercent / 100 : 0;

    const desiredMargin = Math.max(0, Number(s.desiredMargin) || 0);
    const marginRate = desiredMargin / 100;

    let isInvalidRate = false;
    let combinedRatePct = 0;
    let divisor = 1;
    let finalPrice = 0;
    let taxAmount = 0;
    let netProfit = 0;
    let realMarginPct = 0;

    if (s.pricingMode === 'margin') {
      const combinedRate = taxRate + marginRate;
      combinedRatePct = combinedRate * 100;
      divisor = 1 - combinedRate;

      if (combinedRate >= 1) {
        isInvalidRate = true;
        finalPrice = 0;
        taxAmount = 0;
        netProfit = 0;
        realMarginPct = 0;
      } else {
        if (s.taxMode === 'percent') {
          // Fórmula por dentro: Preço = Custos Totais / (1 - (Imposto% + Margem%))
          finalPrice = totalCosts / divisor;
          taxAmount = finalPrice * taxRate;
        } else {
          // Com imposto fixo diluído: P * (1 - Margem%) = Custos Totais + Imposto Fixo
          finalPrice = (totalCosts + dilutedFixedTax) / divisor;
          taxAmount = dilutedFixedTax;
        }
        netProfit = finalPrice - totalCosts - taxAmount;
        realMarginPct = finalPrice > 0 ? (netProfit / finalPrice) * 100 : 0;
      }
    } else {
      // Modo Preço Fechado
      finalPrice = Math.max(0, Number(s.closedPrice) || 0);
      if (s.taxMode === 'percent') {
        if (taxRate >= 1) {
          isInvalidRate = true;
          combinedRatePct = taxPercent;
        }
        taxAmount = finalPrice * taxRate;
      } else {
        taxAmount = dilutedFixedTax;
      }
      netProfit = finalPrice - totalCosts - taxAmount;
      realMarginPct = finalPrice > 0 ? (netProfit / finalPrice) * 100 : 0;
      combinedRatePct = s.taxMode === 'percent' ? taxPercent + Math.max(0, realMarginPct) : Math.max(0, realMarginPct);
      divisor = totalCosts > 0 && finalPrice > 0 ? totalCosts / finalPrice : 1;
    }

    const reservePercent = Math.min(100, Math.max(0, Number(s.reservePercent) || 0));
    const partnersPercent = 100 - reservePercent;
    const partnersCount = Math.max(1, Math.floor(Number(s.partnersCount) || 1));

    const positiveProfit = Math.max(0, netProfit);
    const companyReserve = positiveProfit * (reservePercent / 100);
    const partnersTotal = positiveProfit * (partnersPercent / 100);
    const perPartner = partnersTotal / partnersCount;

    const effectiveHourly = hours > 0 && finalPrice > 0 ? finalPrice / hours : 0;
    const markup = !isInvalidRate && divisor > 0 ? 1 / divisor : 0;

    // Composition percentages relative to finalPrice
    const base = finalPrice > 0 ? finalPrice : 1;
    const directPct = finalPrice > 0 ? (directCostTotal / base) * 100 : 0;
    const laborPct = finalPrice > 0 ? (laborCost / base) * 100 : 0;
    const totalCostPct = finalPrice > 0 ? (totalCosts / base) * 100 : 0;
    const taxPctOfPrice = finalPrice > 0 ? (taxAmount / base) * 100 : 0;
    const reservePctOfPrice = finalPrice > 0 ? (companyReserve / base) * 100 : 0;
    const partnersPctOfPrice = finalPrice > 0 ? (partnersTotal / base) * 100 : 0;

    // Health state
    let health = 'healthy'; // 'healthy' | 'warning' | 'danger' | 'neutral'
    if (isInvalidRate || (finalPrice > 0 && netProfit < 0)) {
      health = 'danger';
    } else if (finalPrice === 0 && totalCosts === 0) {
      health = 'neutral';
    } else if (realMarginPct < 20) {
      health = 'warning';
    }

    return {
      hours,
      hourlyRate,
      laborCost,
      directCostTotal,
      totalCosts,
      dilutedFixedTax,
      taxAmount,
      taxPctOfPrice,
      finalPrice,
      netProfit,
      realMarginPct,
      isInvalidRate,
      combinedRatePct,
      divisor,
      markup,
      reservePercent,
      partnersPercent,
      partnersCount,
      companyReserve,
      partnersTotal,
      perPartner,
      effectiveHourly,
      directPct,
      laborPct,
      totalCostPct,
      reservePctOfPrice,
      partnersPctOfPrice,
      health,
    };
  }

  /* ========================================================================
     UI Rendering
     ======================================================================== */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function syncInputsFromState() {
    // Project mode toggle
    const isRecorrente = state.projectMode === 'recorrente';
    el.modeRecorrente.classList.toggle('seg-btn-active', isRecorrente);
    el.modeRecorrente.setAttribute('aria-selected', String(isRecorrente));
    el.modeAvulso.classList.toggle('seg-btn-active', !isRecorrente);
    el.modeAvulso.setAttribute('aria-selected', String(!isRecorrente));
    el.hoursPeriodLabel.textContent = isRecorrente ? '(mês)' : '(projeto)';

    el.projectName.value = state.projectName;
    el.hoursInput.value = state.hours;
    el.hourlyRateInput.value = state.hourlyRate;

    // Tax mode
    const isPercentTax = state.taxMode === 'percent';
    el.taxModePercent.classList.toggle('mini-seg-active', isPercentTax);
    el.taxModeFixed.classList.toggle('mini-seg-active', !isPercentTax);
    el.taxPercentGroup.classList.toggle('hidden', !isPercentTax);
    el.taxFixedGroup.classList.toggle('hidden', isPercentTax);

    el.taxPercentInput.value = state.taxPercent;
    el.taxFixedMonthly.value = state.taxFixedMonthly;
    el.taxFixedProjects.value = state.taxFixedProjects;

    // Pricing mode
    const isMarginMode = state.pricingMode === 'margin';
    el.pricingModeMargin.classList.toggle('seg-btn-active', isMarginMode);
    el.pricingModeFixed.classList.toggle('seg-btn-active', !isMarginMode);
    el.pricingMarginGroup.classList.toggle('hidden', !isMarginMode);
    el.pricingFixedGroup.classList.toggle('hidden', isMarginMode);

    el.desiredMarginInput.value = state.desiredMargin;
    el.desiredMarginSlider.value = Math.min(95, Math.max(0, state.desiredMargin));
    el.closedPriceInput.value = state.closedPrice;

    // Reserve & partners
    el.reserveSlider.value = state.reservePercent;
    el.partnersCountInput.value = state.partnersCount;

    renderDirectCostsList();
  }

  function renderDirectCostsList() {
    if (state.directCosts.length === 0) {
      el.directCostsList.innerHTML = `
        <div class="text-center py-4 px-3 rounded-xl bg-surface-950/50 border border-slate-800/70 text-xs text-slate-500">
          Nenhum custo direto adicionado. Use os atalhos acima ou clique em "Adicionar Custo Direto".
        </div>
      `;
      return;
    }

    el.directCostsList.innerHTML = state.directCosts
      .map(
        (item) => `
        <div class="flex items-center gap-2 group" data-cost-id="${escapeHtml(item.id)}">
          <input
            type="text"
            data-cost-field="name"
            value="${escapeHtml(item.name)}"
            placeholder="Descrição do custo (ex.: Freelancer)"
            class="input-field flex-1 min-w-0 text-xs sm:text-sm"
            aria-label="Descrição do custo direto"
          />
          <div class="relative w-32 sm:w-36 shrink-0">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono">R$</span>
            <input
              type="number"
              min="0"
              step="10"
              data-cost-field="value"
              value="${Number(item.value) || 0}"
              class="input-field w-full pl-9 text-right font-mono text-xs sm:text-sm"
              aria-label="Valor do custo direto em reais"
            />
          </div>
          <button
            type="button"
            data-cost-remove="${escapeHtml(item.id)}"
            title="Remover item"
            aria-label="Remover custo direto"
            class="w-9 h-9 rounded-lg bg-surface-950 hover:bg-rose-500/15 border border-slate-800 hover:border-rose-500/40 text-slate-400 hover:text-rose-400 flex items-center justify-center shrink-0 transition"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      `
      )
      .join('');
  }

  function renderAlerts(res) {
    let alertHtml = '';

    if (res.isInvalidRate) {
      const label =
        state.taxMode === 'percent'
          ? `Imposto (${formatPct(state.taxPercent)}) + Margem (${formatPct(state.desiredMargin)}) = ${formatPct(res.combinedRatePct)}`
          : `Margem Desejada (${formatPct(state.desiredMargin)})`;

      alertHtml = `
        <div class="rounded-xl p-4 bg-rose-500/12 border border-rose-500/45 flex items-start gap-3 shadow-lg shadow-rose-950/30">
          <div class="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0 mt-0.5">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div class="text-xs sm:text-sm">
            <p class="font-bold text-rose-200">Precificação impossível: soma de alíquotas ≥ 100%</p>
            <p class="text-rose-200/85 mt-0.5">
              ${label}. Na formação de preço por dentro, o divisor <code class="font-mono bg-rose-950/60 px-1.5 py-0.5 rounded">1 − (Imposto% + Margem%)</code> precisa ser maior que zero. Reduza a margem desejada ou a alíquota de imposto.
            </p>
          </div>
        </div>
      `;
    } else if (res.finalPrice > 0 && res.netProfit < 0) {
      alertHtml = `
        <div class="rounded-xl p-4 bg-rose-500/12 border border-rose-500/45 flex items-start gap-3 shadow-lg shadow-rose-950/30">
          <div class="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0 mt-0.5">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div class="text-xs sm:text-sm">
            <p class="font-bold text-rose-200">Alerta de Prejuízo Operacional (${formatPct(res.realMarginPct)})</p>
            <p class="text-rose-200/85 mt-0.5">
              O preço fechado de <strong class="font-mono text-white">${formatBRL(res.finalPrice)}</strong> é insuficiente para cobrir custos totais e impostos. Déficit estimado de <strong class="font-mono text-rose-200">${formatBRL(Math.abs(res.netProfit))}</strong>.
            </p>
          </div>
        </div>
      `;
    } else if (res.finalPrice > 0 && res.realMarginPct < 20) {
      alertHtml = `
        <div class="rounded-xl p-4 bg-amber-500/12 border border-amber-500/45 flex items-start gap-3 shadow-lg shadow-amber-950/25">
          <div class="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div class="text-xs sm:text-sm">
            <p class="font-bold text-amber-200">Margem líquida abaixo de 20% (${formatPct(res.realMarginPct)})</p>
            <p class="text-amber-200/85 mt-0.5">
              Sua operação está com folga reduzida para imprevistos, revisões de escopo ou retenção de caixa. Considere elevar o valor ou otimizar custos diretos.
            </p>
          </div>
        </div>
      `;
    }

    if (alertHtml) {
      el.alertContainer.innerHTML = alertHtml;
      el.alertContainer.classList.remove('hidden');
    } else {
      el.alertContainer.innerHTML = '';
      el.alertContainer.classList.add('hidden');
    }
  }

  function renderChart(res) {
    const radius = 68;
    const circumference = 2 * Math.PI * radius;

    const segments = [
      {
        label: 'Mão de Obra (Horas)',
        value: res.laborCost,
        pct: res.laborPct,
        color: '#38bdf8', // sky-400
      },
      {
        label: 'Custos Diretos',
        value: res.directCostTotal,
        pct: res.directPct,
        color: '#a78bfa', // violet-400
      },
      {
        label: 'Impostos',
        value: res.taxAmount,
        pct: res.taxPctOfPrice,
        color: '#fbbf24', // amber-400
      },
      {
        label: 'Caixa da Empresa',
        value: res.companyReserve,
        pct: res.reservePctOfPrice,
        color: '#22d3ee', // cyan-400
      },
      {
        label: `Sócios (${res.partnersCount}x)`,
        value: res.partnersTotal,
        pct: res.partnersPctOfPrice,
        color: '#34d399', // emerald-400
      },
    ];

    // If invalid or zero price, empty chart
    if (res.isInvalidRate || res.finalPrice <= 0) {
      el.donutSegments.innerHTML = '';
      el.segmentedBar.innerHTML = '<div class="w-full h-full bg-slate-800/70"></div>';
      el.donutCenterMargin.textContent = res.isInvalidRate ? 'Erro' : '0,0%';
      el.donutCenterMargin.className = 'text-2xl font-extrabold font-mono text-rose-400 mt-0.5';
      el.donutCenterSub.textContent = res.isInvalidRate ? 'taxa ≥ 100%' : 'sem preço';
      el.chartTotalBadge.textContent = '—';
      el.chartLegend.innerHTML = segments
        .map(
          (seg) => `
          <div class="flex items-center justify-between text-xs">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${seg.color}"></span>
              <span class="text-slate-300 truncate">${escapeHtml(seg.label)}</span>
            </div>
            <div class="flex items-center gap-3 font-mono shrink-0">
              <span class="text-slate-400">${formatBRL(0)}</span>
              <span class="text-slate-500 w-12 text-right">0,0%</span>
            </div>
          </div>
        `
        )
        .join('');
      return;
    }

    // Normalize segment widths if operating at a loss (costs + taxes > 100% of price)
    const rawTotalPct = segments.reduce((acc, s) => acc + Math.max(0, s.pct), 0);
    const scale = rawTotalPct > 0 ? 100 / rawTotalPct : 0;

    let offsetAcc = 0;
    const svgParts = [];
    const barParts = [];

    segments.forEach((seg) => {
      const normalizedPct = Math.max(0, seg.pct) * scale;
      if (normalizedPct <= 0.05) return;

      const dashLen = (normalizedPct / 100) * circumference;
      const gapLen = Math.max(0, circumference - dashLen);

      svgParts.push(
        `<circle
          cx="90"
          cy="90"
          r="${radius}"
          fill="none"
          stroke="${seg.color}"
          stroke-width="20"
          stroke-dasharray="${dashLen.toFixed(2)} ${gapLen.toFixed(2)}"
          stroke-dashoffset="${(-offsetAcc).toFixed(2)}"
        ></circle>`
      );

      offsetAcc += dashLen;

      barParts.push(
        `<div
          style="width: ${normalizedPct.toFixed(2)}%; background: ${seg.color};"
          title="${escapeHtml(seg.label)}: ${formatBRL(seg.value)} (${formatPct(seg.pct)})"
          class="h-full transition-all duration-300"
        ></div>`
      );
    });

    el.donutSegments.innerHTML = svgParts.join('');
    el.segmentedBar.innerHTML = barParts.join('');

    // Donut center text
    el.donutCenterMargin.textContent = formatPct(res.realMarginPct);
    if (res.health === 'danger') {
      el.donutCenterMargin.className = 'text-2xl font-extrabold font-mono text-rose-400 mt-0.5';
      el.donutCenterSub.textContent = 'prejuízo';
    } else if (res.health === 'warning') {
      el.donutCenterMargin.className = 'text-2xl font-extrabold font-mono text-amber-300 mt-0.5';
      el.donutCenterSub.textContent = 'atenção';
    } else {
      el.donutCenterMargin.className = 'text-2xl font-extrabold font-mono text-emerald-400 mt-0.5';
      el.donutCenterSub.textContent = 'líquida';
    }

    el.chartTotalBadge.textContent = res.netProfit < 0 ? 'Custos > 100%' : '100% do preço';

    el.chartLegend.innerHTML = segments
      .map(
        (seg) => `
        <div class="flex items-center justify-between text-xs gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${seg.color}"></span>
            <span class="text-slate-300 truncate">${escapeHtml(seg.label)}</span>
          </div>
          <div class="flex items-center gap-3 font-mono shrink-0">
            <span class="text-slate-200 font-medium">${formatBRL(seg.value)}</span>
            <span class="text-slate-400 w-12 text-right">${formatPct(seg.pct)}</span>
          </div>
        </div>
      `
      )
      .join('');
  }

  function renderPrintSheet(res) {
    const nowStr = new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date());

    const modeLabel =
      state.projectMode === 'recorrente' ? 'Contrato Recorrente (Mensal)' : 'Projeto Avulso';
    const priceSuffix = state.projectMode === 'recorrente' ? '/mês' : ' (valor único)';
    const title = state.projectName.trim() || 'Projeto sem nome';
    const taxDesc =
      state.taxMode === 'percent'
        ? `Percentual (${formatPct(state.taxPercent)} sobre faturamento)`
        : `Fixo Mensal Diluído (${formatBRL(state.taxFixedMonthly)} ÷ ${state.taxFixedProjects} proj.)`;

    const directRows =
      state.directCosts.length > 0
        ? state.directCosts
            .map(
              (c) => `
              <tr>
                <td>${escapeHtml(c.name || 'Custo direto')}</td>
                <td>Custo Direto</td>
                <td class="num">${formatBRL(Number(c.value) || 0)}</td>
              </tr>`
            )
            .join('')
        : `<tr><td colspan="3" style="color:#64748b;">Nenhum custo direto informado.</td></tr>`;

    let warningBlock = '';
    if (res.isInvalidRate) {
      warningBlock = `<div class="print-alert">ERRO DE PRECIFICAÇÃO: A soma de Imposto% + Margem% é igual ou superior a 100%. Ajuste os parâmetros.</div>`;
    } else if (res.netProfit < 0) {
      warningBlock = `<div class="print-alert">ALERTA: Operação com prejuízo estimado de ${formatBRL(Math.abs(res.netProfit))} (margem de ${formatPct(res.realMarginPct)}).</div>`;
    } else if (res.realMarginPct < 20) {
      warningBlock = `<div class="print-alert">ATENÇÃO: Margem líquida real de ${formatPct(res.realMarginPct)} está abaixo do patamar recomendado de 20%.</div>`;
    }

    el.printSheet.innerHTML = `
      <div class="print-header">
        <div>
          <div class="print-brand">PrecificaPro — Demonstrativo de Precificação</div>
          <div class="print-sub">Relatório Financeiro de Projeto Criativo / Marketing Digital</div>
        </div>
        <div class="print-meta">
          <div><strong>Data:</strong> ${escapeHtml(nowStr)}</div>
          <div><strong>Formato:</strong> ${escapeHtml(modeLabel)}</div>
        </div>
      </div>

      <div style="margin-bottom:14px;">
        <div style="font-size:11px;color:#64748b;text-transform:uppercase;font-weight:700;">Cliente / Projeto</div>
        <div style="font-size:17px;font-weight:700;color:#0f172a;margin-top:2px;">${escapeHtml(title)}</div>
      </div>

      ${warningBlock}

      <div class="print-hero">
        <div>
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#475569;font-weight:700;">
            ${state.pricingMode === 'margin' ? 'Preço Final Sugerido (Por Dentro)' : 'Preço Fechado Analisado'}
          </div>
          <div class="print-price">${formatBRL(res.finalPrice)}<span style="font-size:13px;font-weight:600;color:#475569;">${priceSuffix}</span></div>
        </div>
        <div style="text-align:right;font-size:11px;color:#334155;">
          <div><strong>Valor/Hora Efetivo:</strong> ${formatBRL(res.effectiveHourly)}/h</div>
          <div><strong>Margem Líquida Real:</strong> ${formatPct(res.realMarginPct)}</div>
        </div>
      </div>

      <div class="print-grid">
        <div class="print-box">
          <div class="print-box-label">Custo Total</div>
          <div class="print-box-val">${formatBRL(res.totalCosts)}</div>
          <div class="print-box-sub">${formatPct(res.totalCostPct)} do preço final</div>
        </div>
        <div class="print-box">
          <div class="print-box-label">Impostos</div>
          <div class="print-box-val">${formatBRL(res.taxAmount)}</div>
          <div class="print-box-sub">${formatPct(res.taxPctOfPrice)} do preço final</div>
        </div>
        <div class="print-box">
          <div class="print-box-label">Lucro Líquido</div>
          <div class="print-box-val" style="color:${res.netProfit < 0 ? '#be123c' : '#047857'};">${formatBRL(res.netProfit)}</div>
          <div class="print-box-sub">Margem real: ${formatPct(res.realMarginPct)}</div>
        </div>
      </div>

      <div class="print-section-title">Detalhamento de Custos e Tributos</div>
      <table class="print-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Categoria</th>
            <th class="num">Valor</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Tempo Técnico (${res.hours}h × ${formatBRL(res.hourlyRate)}/h)</td>
            <td>Mão de Obra</td>
            <td class="num">${formatBRL(res.laborCost)}</td>
          </tr>
          ${directRows}
          <tr>
            <td>${escapeHtml(taxDesc)}</td>
            <td>Tributação</td>
            <td class="num">${formatBRL(res.taxAmount)}</td>
          </tr>
        </tbody>
      </table>

      <div class="print-section-title">Divisão do Lucro Líquido (Caixa &amp; Sócios)</div>
      <table class="print-table">
        <thead>
          <tr>
            <th>Destino</th>
            <th>Regra</th>
            <th class="num">Valor Líquido</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Caixa da Empresa</strong></td>
            <td>${res.reservePercent}% do lucro líquido</td>
            <td class="num"><strong>${formatBRL(res.companyReserve)}</strong></td>
          </tr>
          <tr>
            <td><strong>Distribuição Total aos Sócios</strong></td>
            <td>${res.partnersPercent}% do lucro líquido (${res.partnersCount} ${res.partnersCount === 1 ? 'sócio' : 'sócios'})</td>
            <td class="num"><strong>${formatBRL(res.partnersTotal)}</strong></td>
          </tr>
          <tr style="background:#ecfdf5;">
            <td><strong>Valor Individual por Sócio</strong></td>
            <td>Divisão igualitária (÷ ${res.partnersCount})</td>
            <td class="num" style="color:#047857;"><strong>${formatBRL(res.perPartner)}</strong></td>
          </tr>
        </tbody>
      </table>

      <div class="print-footer">
        <span>Gerado por PrecificaPro — Formação de Preço por Dentro</span>
        <span>Fórmula: Preço = Custos / (1 − (Imposto% + Margem%))</span>
      </div>
    `;
  }

  function renderHistory() {
    el.historyBadge.textContent = String(historyItems.length);

    if (lastResult) {
      el.historyCurrentRef.textContent = `${formatBRL(lastResult.finalPrice)} (${formatPct(lastResult.realMarginPct)})`;
    }

    if (historyItems.length === 0) {
      el.historyList.innerHTML = `
        <div class="text-center py-12 px-4">
          <div class="w-12 h-12 mx-auto rounded-2xl bg-surface-800 border border-slate-700/70 flex items-center justify-center text-slate-400 mb-3">
            <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
          </div>
          <p class="text-sm font-semibold text-slate-200">Nenhuma simulação salva</p>
          <p class="text-xs text-slate-400 mt-1">Salve cenários diferentes para comparar preços, margens e divisão entre sócios.</p>
        </div>
      `;
      return;
    }

    el.historyList.innerHTML = historyItems
      .map((entry) => {
        const modePill =
          entry.state.projectMode === 'recorrente'
            ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">Recorrente</span>'
            : '<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">Avulso</span>';

        // Comparison delta vs active scenario
        let deltaBadge = '';
        if (lastResult && lastResult.finalPrice > 0 && entry.summary.finalPrice > 0) {
          const diff = entry.summary.finalPrice - lastResult.finalPrice;
          if (Math.abs(diff) >= 0.01) {
            const sign = diff > 0 ? '+' : '−';
            const cls = diff > 0 ? 'text-cyan-300 bg-cyan-500/10' : 'text-amber-300 bg-amber-500/10';
            deltaBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-mono ${cls}">${sign}${formatBRL(Math.abs(diff))} vs atual</span>`;
          } else {
            deltaBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-400 bg-slate-800">Igual ao atual</span>`;
          }
        }

        const marginColor =
          entry.summary.realMarginPct < 0
            ? 'text-rose-400'
            : entry.summary.realMarginPct < 20
              ? 'text-amber-300'
              : 'text-emerald-400';

        return `
          <article class="p-4 rounded-xl bg-surface-950/90 border border-slate-800 hover:border-slate-700 transition space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h3 class="text-xs font-bold text-white truncate">${escapeHtml(entry.state.projectName || 'Sem nome')}</h3>
                <div class="flex items-center gap-2 mt-1">
                  ${modePill}
                  <span class="text-[10px] text-slate-500">${escapeHtml(entry.savedAt)}</span>
                </div>
              </div>
              <button
                type="button"
                data-history-delete="${escapeHtml(entry.id)}"
                title="Excluir simulação"
                class="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
              >
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>

            <div class="flex items-baseline justify-between gap-2">
              <span class="text-lg font-extrabold font-mono text-white">${formatBRL(entry.summary.finalPrice)}</span>
              ${deltaBadge}
            </div>

            <div class="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
              <div>
                <span class="block text-slate-500">Margem</span>
                <strong class="font-mono ${marginColor}">${formatPct(entry.summary.realMarginPct)}</strong>
              </div>
              <div>
                <span class="block text-slate-500">Caixa</span>
                <strong class="font-mono text-cyan-300">${formatBRL(entry.summary.companyReserve)}</strong>
              </div>
              <div>
                <span class="block text-slate-500">Por Sócio (${entry.summary.partnersCount}x)</span>
                <strong class="font-mono text-emerald-300">${formatBRL(entry.summary.perPartner)}</strong>
              </div>
            </div>

            <button
              type="button"
              data-history-load="${escapeHtml(entry.id)}"
              class="w-full py-2 rounded-lg text-xs font-semibold bg-surface-800 hover:bg-emerald-500/15 text-slate-200 hover:text-emerald-300 border border-slate-700/80 hover:border-emerald-500/40 transition"
            >
              Carregar Cenário na Calculadora
            </button>
          </article>
        `;
      })
      .join('');
  }

  function updateDashboard() {
    const res = calculate(state);
    lastResult = res;
    saveDraft();

    // Subtotals in input cards
    el.laborSubtotal.textContent = formatBRL(res.laborCost);
    el.directCostsSubtotal.textContent = formatBRL(res.directCostTotal);
    el.taxDilutedPreview.textContent = formatBRL(res.dilutedFixedTax);

    // Divisor & Markup display
    if (res.isInvalidRate) {
      el.divisorDisplay.textContent = 'Inválido (≤ 0)';
      el.divisorDisplay.className = 'font-mono text-rose-400';
      el.markupDisplay.textContent = 'Markup: —';
    } else {
      el.divisorDisplay.textContent = decimalFormatter.format(res.divisor);
      el.divisorDisplay.className = 'font-mono text-slate-200';
      el.markupDisplay.textContent = `Markup: ${decimalFormatter.format(res.markup)}x`;
    }

    // Reserve & Partners slider visuals
    el.reservePercentLabel.textContent = `${res.reservePercent}%`;
    el.partnersPercentLabel.textContent = `${res.partnersPercent}%`;
    el.splitBarReserve.style.width = `${res.reservePercent}%`;
    el.splitBarPartners.style.width = `${res.partnersPercent}%`;

    // Alerts
    renderAlerts(res);

    // Hero Card
    const isRecorrente = state.projectMode === 'recorrente';
    el.dashboardModeBadge.textContent = isRecorrente
      ? 'Contrato Recorrente (Mensal)'
      : 'Projeto Avulso';
    el.dashboardProjectTitle.textContent =
      state.projectName.trim() || 'Projeto sem nome definido';
    el.kpiPriceLabel.textContent =
      state.pricingMode === 'margin' ? 'Preço Final Sugerido' : 'Preço Fechado (Simulação)';
    el.kpiFinalPrice.textContent = res.isInvalidRate ? '—' : formatBRL(res.finalPrice);
    el.kpiPriceSuffix.textContent = isRecorrente ? '/mês' : 'valor único';
    el.kpiEffectiveHourly.textContent =
      res.hours > 0 && !res.isInvalidRate ? `${formatBRL(res.effectiveHourly)}/h` : '—';

    // Hero health state & badge
    el.heroCard.classList.remove('state-warning', 'state-danger');
    if (res.health === 'danger') {
      el.heroCard.classList.add('state-danger');
      el.dashboardHealthBadge.textContent = res.isInvalidRate ? 'Taxa Inválida' : 'Prejuízo';
      el.dashboardHealthBadge.className =
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40';
    } else if (res.health === 'warning') {
      el.heroCard.classList.add('state-warning');
      el.dashboardHealthBadge.textContent = 'Margem Baixa (< 20%)';
      el.dashboardHealthBadge.className =
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40';
    } else if (res.health === 'neutral') {
      el.dashboardHealthBadge.textContent = 'Aguardando dados';
      el.dashboardHealthBadge.className =
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-700/50 text-slate-300 border border-slate-600/50';
    } else {
      el.dashboardHealthBadge.textContent = 'Margem Saudável';
      el.dashboardHealthBadge.className =
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
    }

    // KPI Cards
    el.kpiTotalCost.textContent = formatBRL(res.totalCosts);
    el.kpiCostPct.textContent = res.isInvalidRate ? '—' : formatPct(res.totalCostPct);
    el.kpiCostBreakdown.textContent = `Horas ${formatBRL(res.laborCost)} + Diretos ${formatBRL(res.directCostTotal)}`;

    el.kpiTaxValue.textContent = res.isInvalidRate ? '—' : formatBRL(res.taxAmount);
    el.kpiTaxPct.textContent = res.isInvalidRate ? '—' : formatPct(res.taxPctOfPrice);
    el.kpiTaxDesc.textContent =
      state.taxMode === 'percent'
        ? `Alíquota de ${formatPct(state.taxPercent)}`
        : `MEI/Fixo (${formatBRL(state.taxFixedMonthly)} ÷ ${state.taxFixedProjects})`;

    el.kpiNetProfit.textContent = res.isInvalidRate ? '—' : formatBRL(res.netProfit);
    el.kpiMarginPct.textContent = res.isInvalidRate ? '—' : formatPct(res.realMarginPct);
    if (res.health === 'danger') {
      el.kpiNetProfit.className = 'text-xl font-bold font-mono text-rose-400';
      el.kpiMarginPct.className = 'text-xs font-mono font-bold text-rose-400';
      el.kpiProfitDesc.textContent = res.isInvalidRate ? 'Ajuste imposto + margem' : 'Abaixo do ponto de equilíbrio';
    } else if (res.health === 'warning') {
      el.kpiNetProfit.className = 'text-xl font-bold font-mono text-amber-300';
      el.kpiMarginPct.className = 'text-xs font-mono font-bold text-amber-300';
      el.kpiProfitDesc.textContent = 'Abaixo do ideal (≥ 20%)';
    } else {
      el.kpiNetProfit.className = 'text-xl font-bold font-mono text-emerald-400';
      el.kpiMarginPct.className = 'text-xs font-mono font-bold text-emerald-400';
      el.kpiProfitDesc.textContent = 'Resultado líquido após impostos';
    }

    el.kpiReservePct.textContent = `${res.reservePercent}% do lucro`;
    el.kpiReserveValue.textContent = res.isInvalidRate ? '—' : formatBRL(res.companyReserve);

    el.kpiPartnersBadge.textContent = `${res.partnersCount} ${res.partnersCount === 1 ? 'sócio' : 'sócios'}`;
    el.kpiPerPartner.textContent = res.isInvalidRate ? '—' : formatBRL(res.perPartner);
    el.kpiPartnersTotalDesc.textContent = `Pool total: ${formatBRL(res.partnersTotal)} (${res.partnersPercent}% do lucro)`;

    // Chart, Print sheet, History reference
    renderChart(res);
    renderPrintSheet(res);
    renderHistory();
  }

  /* ========================================================================
     Actions: Toast, History Drawer, Copy Summary, Export PDF
     ======================================================================== */
  function showToast(message) {
    el.toastMessage.textContent = message;
    el.toast.classList.add('toast-show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.toast.classList.remove('toast-show');
    }, 2600);
  }

  function openHistoryDrawer() {
    el.historyOverlay.classList.remove('hidden');
    el.historyDrawer.classList.remove('translate-x-full');
  }

  function closeHistoryDrawer() {
    el.historyOverlay.classList.add('hidden');
    el.historyDrawer.classList.add('translate-x-full');
  }

  function saveCurrentSimulation() {
    if (!lastResult || lastResult.isInvalidRate) {
      showToast('Corrija a alíquota antes de salvar a simulação.');
      return;
    }

    const nowStr = new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());

    const entry = {
      id: uid(),
      savedAt: nowStr,
      state: JSON.parse(JSON.stringify(state)),
      summary: {
        finalPrice: lastResult.finalPrice,
        realMarginPct: lastResult.realMarginPct,
        companyReserve: lastResult.companyReserve,
        perPartner: lastResult.perPartner,
        partnersCount: lastResult.partnersCount,
      },
    };

    historyItems.unshift(entry);
    if (historyItems.length > 30) historyItems.pop();
    persistHistory();
    renderHistory();
    showToast('Simulação salva no histórico!');
  }

  function buildWhatsAppNotionSummary() {
    const res = lastResult || calculate(state);
    const modeLabel =
      state.projectMode === 'recorrente' ? 'Contrato Recorrente (Mensal)' : 'Projeto Avulso';
    const suffix = state.projectMode === 'recorrente' ? '/mês' : '';
    const title = state.projectName.trim() || 'Projeto sem nome';
    const taxLabel =
      state.taxMode === 'percent'
        ? `${formatPct(state.taxPercent)} (${formatBRL(res.taxAmount)})`
        : `Fixo MEI diluído (${formatBRL(res.taxAmount)})`;

    const lines = [
      `📊 *RESUMO DE PRECIFICAÇÃO — PrecificaPro*`,
      ``,
      `📁 *Projeto:* ${title}`,
      `🔄 *Formato:* ${modeLabel}`,
      ``,
      `💰 *Preço Final${state.pricingMode === 'margin' ? ' Sugerido' : ' Fechado'}:* ${formatBRL(res.finalPrice)}${suffix}`,
      `⏱️ *Esforço:* ${res.hours}h (Valor/hora efetivo: ${formatBRL(res.effectiveHourly)}/h)`,
      ``,
      `📉 *Estrutura de Custos e Impostos:*`,
      `• Mão de Obra: ${formatBRL(res.laborCost)}`,
      `• Custos Diretos: ${formatBRL(res.directCostTotal)}`,
      `• Custo Total: ${formatBRL(res.totalCosts)} (${formatPct(res.totalCostPct)})`,
      `• Impostos: ${taxLabel}`,
      ``,
      `📈 *Resultado Líquido:*`,
      `• Lucro Líquido: ${formatBRL(res.netProfit)} (*${formatPct(res.realMarginPct)}*)`,
      `• Caixa da Empresa (${res.reservePercent}%): ${formatBRL(res.companyReserve)}`,
      `• Sócios (${res.partnersPercent}% ÷ ${res.partnersCount}): *${formatBRL(res.perPartner)}* por sócio`,
    ];

    if (res.realMarginPct < 20 && !res.isInvalidRate) {
      lines.push('', `⚠️ _Atenção: Margem líquida abaixo de 20%._`);
    }

    return lines.join('\n');
  }

  async function copySummary() {
    const text = buildWhatsAppNotionSummary();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      showToast('Resumo copiado para WhatsApp / Notion!');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast('Resumo copiado para WhatsApp / Notion!');
    }
  }

  /* ========================================================================
     Event Listeners
     ======================================================================== */
  function bindEvents() {
    // Project Mode
    [el.modeRecorrente, el.modeAvulso].forEach((btn) => {
      btn.addEventListener('click', () => {
        state.projectMode = btn.dataset.projectMode;
        syncInputsFromState();
        updateDashboard();
      });
    });

    // Project Name
    el.projectName.addEventListener('input', (e) => {
      state.projectName = e.target.value;
      updateDashboard();
    });

    // Hours & Rate
    el.hoursInput.addEventListener('input', (e) => {
      state.hours = Math.max(0, parseFloat(e.target.value) || 0);
      updateDashboard();
    });

    el.hourlyRateInput.addEventListener('input', (e) => {
      state.hourlyRate = Math.max(0, parseFloat(e.target.value) || 0);
      updateDashboard();
    });

    // Direct Costs: Add empty row
    el.btnAddCost.addEventListener('click', () => {
      state.directCosts.push({ id: uid(), name: '', value: 0 });
      renderDirectCostsList();
      updateDashboard();
      const lastInput = el.directCostsList.querySelector(
        '[data-cost-id]:last-child input[data-cost-field="name"]'
      );
      if (lastInput) lastInput.focus();
    });

    // Direct Costs: Quick preset chips
    document.querySelectorAll('[data-preset-name]').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.directCosts.push({
          id: uid(),
          name: chip.dataset.presetName,
          value: parseFloat(chip.dataset.presetValue) || 0,
        });
        renderDirectCostsList();
        updateDashboard();
      });
    });

    // Direct Costs: Delegated input & delete
    el.directCostsList.addEventListener('input', (e) => {
      const row = e.target.closest('[data-cost-id]');
      if (!row) return;
      const item = state.directCosts.find((c) => c.id === row.dataset.costId);
      if (!item) return;

      const field = e.target.dataset.costField;
      if (field === 'name') {
        item.name = e.target.value;
      } else if (field === 'value') {
        item.value = Math.max(0, parseFloat(e.target.value) || 0);
      }
      updateDashboard();
    });

    el.directCostsList.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('[data-cost-remove]');
      if (!removeBtn) return;
      const idToRemove = removeBtn.dataset.costRemove;
      state.directCosts = state.directCosts.filter((c) => c.id !== idToRemove);
      renderDirectCostsList();
      updateDashboard();
    });

    // Tax Regime
    [el.taxModePercent, el.taxModeFixed].forEach((btn) => {
      btn.addEventListener('click', () => {
        state.taxMode = btn.dataset.taxMode;
        syncInputsFromState();
        updateDashboard();
      });
    });

    el.taxPercentInput.addEventListener('input', (e) => {
      state.taxPercent = Math.max(0, parseFloat(e.target.value) || 0);
      updateDashboard();
    });

    document.querySelectorAll('[data-tax-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.taxMode = 'percent';
        state.taxPercent = parseFloat(btn.dataset.taxPreset) || 0;
        syncInputsFromState();
        updateDashboard();
      });
    });

    el.taxFixedMonthly.addEventListener('input', (e) => {
      state.taxFixedMonthly = Math.max(0, parseFloat(e.target.value) || 0);
      updateDashboard();
    });

    el.taxFixedProjects.addEventListener('input', (e) => {
      state.taxFixedProjects = Math.max(1, parseInt(e.target.value, 10) || 1);
      updateDashboard();
    });

    // Pricing Mode
    [el.pricingModeMargin, el.pricingModeFixed].forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.pricingMode;
        if (nextMode === 'fixed' && state.pricingMode === 'margin' && lastResult && lastResult.finalPrice > 0) {
          // Pre-fill closed price smoothly if user hasn't customized or keep current value
          if (!state.closedPrice) {
            state.closedPrice = Math.round(lastResult.finalPrice);
          }
        }
        state.pricingMode = nextMode;
        syncInputsFromState();
        updateDashboard();
      });
    });

    el.desiredMarginSlider.addEventListener('input', (e) => {
      state.desiredMargin = parseFloat(e.target.value) || 0;
      el.desiredMarginInput.value = state.desiredMargin;
      updateDashboard();
    });

    el.desiredMarginInput.addEventListener('input', (e) => {
      state.desiredMargin = Math.max(0, parseFloat(e.target.value) || 0);
      el.desiredMarginSlider.value = Math.min(95, state.desiredMargin);
      updateDashboard();
    });

    document.querySelectorAll('[data-margin-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pricingMode = 'margin';
        state.desiredMargin = parseFloat(btn.dataset.marginPreset) || 0;
        syncInputsFromState();
        updateDashboard();
      });
    });

    el.closedPriceInput.addEventListener('input', (e) => {
      state.closedPrice = Math.max(0, parseFloat(e.target.value) || 0);
      updateDashboard();
    });

    // Reserve & Partners Split
    el.reserveSlider.addEventListener('input', (e) => {
      state.reservePercent = Math.min(100, Math.max(0, parseInt(e.target.value, 10) || 0));
      updateDashboard();
    });

    el.partnersCountInput.addEventListener('input', (e) => {
      state.partnersCount = Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1));
      updateDashboard();
    });

    el.btnPartnersDec.addEventListener('click', () => {
      state.partnersCount = Math.max(1, state.partnersCount - 1);
      el.partnersCountInput.value = state.partnersCount;
      updateDashboard();
    });

    el.btnPartnersInc.addEventListener('click', () => {
      state.partnersCount = Math.min(50, state.partnersCount + 1);
      el.partnersCountInput.value = state.partnersCount;
      updateDashboard();
    });

    // Header & Dashboard Actions
    el.btnReset.addEventListener('click', () => {
      state = createDefaultState();
      syncInputsFromState();
      updateDashboard();
      showToast('Valores padrão restaurados.');
    });

    [el.btnSaveSim, el.btnSaveSimSecondary, el.btnSaveFromDrawer].forEach((btn) => {
      btn.addEventListener('click', saveCurrentSimulation);
    });

    el.btnCopySummary.addEventListener('click', copySummary);

    el.btnExportPdf.addEventListener('click', () => {
      if (lastResult) renderPrintSheet(lastResult);
      window.print();
    });

    // History Drawer
    el.btnToggleHistory.addEventListener('click', openHistoryDrawer);
    el.btnCloseHistory.addEventListener('click', closeHistoryDrawer);
    el.historyOverlay.addEventListener('click', closeHistoryDrawer);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeHistoryDrawer();
    });

    el.btnClearHistory.addEventListener('click', () => {
      if (historyItems.length === 0) return;
      historyItems = [];
      persistHistory();
      renderHistory();
      showToast('Histórico limpo.');
    });

    el.historyList.addEventListener('click', (e) => {
      const loadBtn = e.target.closest('[data-history-load]');
      if (loadBtn) {
        const found = historyItems.find((h) => h.id === loadBtn.dataset.historyLoad);
        if (found) {
          state = JSON.parse(JSON.stringify(found.state));
          syncInputsFromState();
          updateDashboard();
          closeHistoryDrawer();
          showToast('Cenário carregado!');
        }
        return;
      }

      const delBtn = e.target.closest('[data-history-delete]');
      if (delBtn) {
        historyItems = historyItems.filter((h) => h.id !== delBtn.dataset.historyDelete);
        persistHistory();
        renderHistory();
        showToast('Simulação removida.');
      }
    });
  }

  // Initialize
  syncInputsFromState();
  bindEvents();
  updateDashboard();
})();
