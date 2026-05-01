"use client";

import {
  BadgeDollarSign,
  BarChart3,
  Building2,
  Calculator,
  Check,
  CircleHelp,
  Coins,
  Crown,
  Edit3,
  ExternalLink,
  Landmark,
  LoaderCircle,
  RefreshCcw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Rates = {
  google: number;
  boc: number;
  paypalHkd: number;
  hkdCny: number;
};

type Fees = {
  pIn: number;
  pOut: number;
  pConv: number;
  ppWire: number;
  ppBank: number;
  ppHkFee: number;
  ppHkThres: number;
};

type FeeKey = keyof Fees;
type MethodKey = "payoneer" | "paypalCn" | "paypalHk";

const initialRates: Rates = {
  google: 7.24,
  boc: 7.22,
  paypalHkd: 7.59,
  hkdCny: 0.92,
};

const initialFees: Fees = {
  pIn: 3,
  pOut: 1.2,
  pConv: 2,
  ppWire: 35,
  ppBank: 10,
  ppHkFee: 3.5,
  ppHkThres: 1000,
};

const bocRatesUrl = "https://www.bankofchina.com/sourcedb/whpj/index.html";
const paypalRatesUrl =
  "https://www.paypal.com/sm/cshelp/article/%E5%9C%A8%E5%93%AA%E9%87%8C%E5%8F%AF%E4%BB%A5%E6%89%BE%E5%88%B0paypal%E7%9A%84%E5%B8%81%E7%A7%8D%E8%AE%A1%E7%AE%97%E5%99%A8%E5%92%8C%E6%B1%87%E7%8E%87%EF%BC%9F-help109?locale.x=zh_SM";

const fmtDisplay = (num: number, decimals = 2) =>
  Number(num).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

const fmtValue = (num: number, decimals = 2) => Number(num).toFixed(decimals);

export function FiverrCalculator() {
  const [amount, setAmount] = useState(1000);
  const [rates, setRates] = useState<Rates>(initialRates);
  const [fees, setFees] = useState<Fees>(initialFees);
  const [editingFee, setEditingFee] = useState<FeeKey | null>(null);
  const [loadingRates, setLoadingRates] = useState(false);

  const results = useMemo(() => {
    const pNetUsd = amount > fees.pIn ? amount - fees.pIn : 0;
    const pFinalCny = pNetUsd * rates.google * (1 - fees.pOut / 100 - fees.pConv / 100);

    const ppCnNetUsd = amount > fees.ppWire + fees.ppBank ? amount - fees.ppWire - fees.ppBank : 0;
    const ppCnRefCny = ppCnNetUsd * rates.boc;

    const hkdGross = amount * rates.paypalHkd;
    const hkdNet = hkdGross >= fees.ppHkThres ? hkdGross : Math.max(0, hkdGross - fees.ppHkFee);
    const ppHkFinalCny = hkdNet * rates.hkdCny;

    const totals: Record<MethodKey, number> = {
      payoneer: pFinalCny,
      paypalCn: ppCnRefCny,
      paypalHk: ppHkFinalCny,
    };

    const best = (Object.entries(totals) as Array<[MethodKey, number]>).reduce<MethodKey | null>(
      (currentBest, [key, value]) => {
        if (value <= 0) return currentBest;
        if (!currentBest || value > totals[currentBest]) return key;
        return currentBest;
      },
      null,
    );

    return {
      best,
      payoneer: {
        netUsd: pNetUsd,
        finalCny: Math.max(0, pFinalCny),
      },
      paypalCn: {
        netUsd: ppCnNetUsd,
        finalCny: Math.max(0, ppCnRefCny),
      },
      paypalHk: {
        netHkd: hkdNet,
        finalCny: Math.max(0, ppHkFinalCny),
      },
    };
  }, [amount, fees, rates]);

  const fetchLiveRates = async () => {
    setLoadingRates(true);

    try {
      const response = await fetch("https://open.er-api.com/v6/latest/USD");
      const data = (await response.json()) as { rates?: { CNY?: number; HKD?: number } };
      const usdCny = data.rates?.CNY;
      const usdHkd = data.rates?.HKD;

      if (usdCny && usdHkd) {
        setRates({
          google: usdCny,
          boc: usdCny * 0.998,
          paypalHkd: usdHkd * 0.975,
          hkdCny: (usdCny / usdHkd) * 0.998,
        });
      }
    } catch (error) {
      console.error("Failed to fetch exchange rates", error);
    } finally {
      setLoadingRates(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(fetchLiveRates, 300);
    return () => window.clearTimeout(timer);
  }, []);

  const updateRate = (key: keyof Rates, value: string) => {
    setRates((current) => ({ ...current, [key]: Number(value) || 0 }));
  };

  const updateFee = (key: FeeKey, value: string) => {
    setFees((current) => ({ ...current, [key]: Number(value) || 0 }));
  };

  return (
    <main className="min-h-screen px-4 py-6 md:px-8">
      <div className="mx-auto max-w-[1400px] space-y-6">
        <header className="mb-8 flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#00E676]/30 bg-[#00E676]/10 text-[#00E676]">
              <Calculator size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-wide text-white">
                Fiverr <span className="text-[#00E676]">提现计算器</span>
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Real-time fee comparison to find the best withdrawal option
              </p>
            </div>
          </div>

          <section className="flex items-center gap-4 rounded-2xl border border-[#00E676]/40 bg-[#131822] px-4 py-3 transition-colors hover:border-[#00E676]">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00E676] text-black">
              <BadgeDollarSign size={22} />
            </div>
            <label className="flex flex-col">
              <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                Total (USD) <CircleHelp size={11} />
              </span>
              <span className="flex items-center">
                <span className="mr-1 text-2xl font-bold text-white">$</span>
                <input
                  type="number"
                  value={amount}
                  onChange={(event) => setAmount(Number(event.target.value) || 0)}
                  className="w-40 bg-transparent text-3xl font-bold text-white outline-none placeholder:text-slate-600"
                />
              </span>
            </label>
          </section>
        </header>

        <section className="rounded-2xl border border-[#262D3D] bg-[#131822] p-5">
          <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#262D3D] pb-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2 text-lg font-bold text-white">
              <TrendingUp size={20} className="text-[#00E676]" />
              Exchange Rates
              <span className="ml-0 flex items-center gap-1 text-xs font-normal text-slate-500 sm:ml-2">
                Rates update in real time <CircleHelp size={12} />
              </span>
            </div>
            <button
              type="button"
              onClick={fetchLiveRates}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#00E676] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#00E676] transition-all hover:bg-[#00E676] hover:text-black disabled:cursor-wait disabled:opacity-70"
              disabled={loadingRates}
            >
              {loadingRates ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCcw size={14} />}
              {loadingRates ? "UPDATING..." : "REFRESH RATES"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-[#262D3D]">
            <RateInput
              label="Google USD / CNY"
              value={rates.google}
              icon={<span className="font-bold text-[#4285F4]">G</span>}
              onChange={(value) => updateRate("google", value)}
            />
            <RateInput
              label="中行现汇买入"
              value={rates.boc}
              icon={<Landmark size={20} className="text-[#00E676]" />}
              onChange={(value) => updateRate("boc", value)}
              sourceLink={{ href: bocRatesUrl, label: "Open Bank of China exchange rates" }}
              padded
            />
            <RateInput
              label="PayPal USD / HKD"
              value={rates.paypalHkd}
              icon={<PayPalMark compact />}
              onChange={(value) => updateRate("paypalHkd", value)}
              sourceLink={{ href: paypalRatesUrl, label: "Open PayPal currency calculator help" }}
              padded
            />
            <RateInput
              label="HKD / CNY"
              value={rates.hkdCny}
              icon={<BarChart3 size={20} className="text-slate-400" />}
              onChange={(value) => updateRate("hkdCny", value)}
              padded
            />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 pt-2 lg:grid-cols-3">
          <MethodCard
            active={results.best === "payoneer"}
            title="Payoneer"
            description="派安盈直接提取到国内银行卡"
            icon={<PayoneerMark />}
            resultLabel="Total Received (CNY)"
            result={`¥ ${fmtDisplay(results.payoneer.finalCny)}`}
          >
            <FeeRow
              label="入账费 (USD)"
              marker="$"
              feeKey="pIn"
              value={fees.pIn}
              editingFee={editingFee}
              setEditingFee={setEditingFee}
              updateFee={updateFee}
            />
            <FeeRow
              label="提现费率 (%)"
              marker="%"
              feeKey="pOut"
              value={fees.pOut}
              editingFee={editingFee}
              setEditingFee={setEditingFee}
              updateFee={updateFee}
            />
            <FeeRow
              label="货币转换费 (%)"
              marker="%"
              feeKey="pConv"
              value={fees.pConv}
              editingFee={editingFee}
              setEditingFee={setEditingFee}
              updateFee={updateFee}
            />
            <Divider />
            <SummaryRow icon={<Calculator size={20} />} label="折合净美元" value={`$${fmtDisplay(results.payoneer.netUsd)}`} />
          </MethodCard>

          <MethodCard
            active={results.best === "paypalCn"}
            title={
              <>
                PayPal <span className="mx-1 font-light text-slate-600">→</span> CN
              </>
            }
            description="电汇至中国境内银行卡"
            icon={<PayPalMark />}
            resultLabel="Reference (CNY)"
            result={`¥ ${fmtDisplay(results.paypalCn.finalCny)}`}
            note="按中行参考现汇买入价估算"
          >
            <FeeRow
              label="提现费 (USD)"
              marker="$"
              feeKey="ppWire"
              value={fees.ppWire}
              editingFee={editingFee}
              setEditingFee={setEditingFee}
              updateFee={updateFee}
            />
            <FeeRow
              label="入账/中转费 (USD)"
              marker="$"
              feeKey="ppBank"
              value={fees.ppBank}
              editingFee={editingFee}
              setEditingFee={setEditingFee}
              updateFee={updateFee}
            />
            <Divider />
            <SummaryRow icon={<Building2 size={20} />} label="实际到账美元" value={`$${fmtDisplay(results.paypalCn.netUsd)}`} />
          </MethodCard>

          <MethodCard
            active={results.best === "paypalHk"}
            title={
              <>
                PayPal <span className="mx-1 font-light text-slate-600">→</span> HK
              </>
            }
            description="提现至香港银行卡"
            icon={<PayPalMark />}
            resultLabel="Total Received (CNY)"
            result={`¥ ${fmtDisplay(results.paypalHk.finalCny)}`}
          >
            <FeeRow
              label="小额提现费 (HKD)"
              marker="$"
              feeKey="ppHkFee"
              value={fees.ppHkFee}
              editingFee={editingFee}
              setEditingFee={setEditingFee}
              updateFee={updateFee}
            />
            <FeeRow
              label="免提现费门槛 (HKD)"
              marker="%"
              feeKey="ppHkThres"
              value={fees.ppHkThres}
              editingFee={editingFee}
              setEditingFee={setEditingFee}
              updateFee={updateFee}
              decimals={0}
            />
            <Divider />
            <SummaryRow icon={<Coins size={20} />} label="净到账港币" value={`${fmtDisplay(results.paypalHk.netHkd)} HKD`} />
          </MethodCard>
        </section>

        <footer className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
          <ShieldCheck size={14} /> Rates are for reference only. Final amounts may vary.
        </footer>
      </div>
    </main>
  );
}

function RateInput({
  label,
  value,
  icon,
  onChange,
  sourceLink,
  padded = false,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  onChange: (value: string) => void;
  sourceLink?: {
    href: string;
    label: string;
  };
  padded?: boolean;
}) {
  return (
    <div className={`flex flex-col ${padded ? "lg:pl-8" : "lg:pl-2"}`}>
      <span className="mb-1 flex items-center gap-1 text-[10px] uppercase text-slate-400">
        {label} <CircleHelp size={11} />
        {sourceLink ? (
          <a
            href={sourceLink.href}
            onClick={(event) => {
              event.preventDefault();
              window.location.assign(sourceLink.href);
            }}
            aria-label={sourceLink.label}
            title={sourceLink.label}
            className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-600 text-slate-400 transition-colors hover:border-[#00E676] hover:text-[#00E676] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E676]"
          >
            <ExternalLink size={11} />
          </a>
        ) : null}
      </span>
      <span className="flex items-center">
        <span className="mr-3 flex h-6 w-6 items-center justify-center">{icon}</span>
        <input
          type="number"
          step="0.0001"
          value={fmtValue(value, 4)}
          onChange={(event) => onChange(event.target.value)}
          className="w-full bg-transparent text-2xl font-bold text-white outline-none"
        />
      </span>
    </div>
  );
}

function MethodCard({
  active,
  title,
  description,
  icon,
  children,
  resultLabel,
  result,
  note,
}: {
  active: boolean;
  title: React.ReactNode;
  description: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  resultLabel: string;
  result: string;
  note?: string;
}) {
  return (
    <article
      className={`relative flex min-h-[32rem] flex-col rounded-2xl border bg-[#161B22] p-6 transition-all md:p-8 ${
        active
          ? "-translate-y-1 border-2 border-[#FFD700] shadow-[0_0_25px_rgba(255,215,0,0.1)]"
          : "border-[#262D3D]"
      }`}
    >
      {active ? (
        <div className="absolute -top-4 right-6 z-20 flex items-center gap-1.5 rounded-full bg-[#FFD700] px-4 py-1.5 text-xs font-bold tracking-wide text-black shadow-lg">
          <Crown size={14} /> BEST CHOICE
        </div>
      ) : null}

      <div className="mb-2 flex items-center">
        <span className="mr-3">{icon}</span>
        <h2 className="text-2xl font-bold tracking-wide text-white">{title}</h2>
      </div>
      <p className="mb-8 ml-11 text-[11px] uppercase text-slate-500">{description}</p>

      <div className="flex-grow space-y-4 text-sm">{children}</div>

      <div className="mt-10">
        <div className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">{resultLabel}</div>
        <div className={`font-mono text-4xl font-bold ${active ? "text-[#00E676]" : "text-white"}`}>{result}</div>
        {note ? (
          <p className="mt-2 flex items-center gap-1 text-[10px] text-slate-500">
            <CircleHelp size={11} /> {note}
          </p>
        ) : null}
      </div>
    </article>
  );
}

function FeeRow({
  label,
  marker,
  feeKey,
  value,
  editingFee,
  setEditingFee,
  updateFee,
  decimals = 2,
}: {
  label: string;
  marker: string;
  feeKey: FeeKey;
  value: number;
  editingFee: FeeKey | null;
  setEditingFee: (feeKey: FeeKey | null) => void;
  updateFee: (feeKey: FeeKey, value: string) => void;
  decimals?: number;
}) {
  const isEditing = editingFee === feeKey;

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 items-center text-slate-400">
        <span className="mr-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-600 text-[10px] text-slate-400">
          {marker}
        </span>
        <span className="truncate">{label}</span>
      </div>
      <div className="flex shrink-0 items-center">
        {isEditing ? (
          <input
            type="number"
            value={value}
            onChange={(event) => updateFee(feeKey, event.target.value)}
            className="w-[82px] rounded border border-[#262D3D] bg-[#0A0D14] px-2 py-1 text-right font-mono text-white outline-none"
            autoFocus
          />
        ) : (
          <span className="font-mono text-white">{fmtDisplay(value, decimals)}</span>
        )}
        <button
          type="button"
          onClick={() => setEditingFee(isEditing ? null : feeKey)}
          className="ml-3 inline-flex items-center gap-1.5 rounded border border-[#333A4A] bg-[#222732] px-2.5 py-1 text-[10px] text-slate-300 transition-colors hover:bg-[#2D3340]"
        >
          {isEditing ? <Check size={12} className="text-[#00E676]" /> : <Edit3 size={12} />}
          {isEditing ? "保存" : "编辑"}
        </button>
      </div>
    </div>
  );
}

function SummaryRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 items-center text-slate-400">
        <span className="mr-2 flex w-5 justify-center text-slate-400">{icon}</span>
        <span className="truncate">{label}</span>
      </div>
      <span className="shrink-0 font-mono font-bold text-white">{value}</span>
    </div>
  );
}

function Divider() {
  return <div className="my-4 border-t border-[#262D3D]" />;
}

function PayoneerMark() {
  return (
    <span className="block h-8 w-8 rounded-full border-[3px] border-[#FF4800] border-t-[#00B2E2]" aria-hidden="true" />
  );
}

function PayPalMark({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded bg-[#0079C1] font-black italic text-white ${
        compact ? "h-6 w-6 text-sm" : "h-8 w-8 text-lg"
      }`}
      aria-hidden="true"
    >
      P
    </span>
  );
}
