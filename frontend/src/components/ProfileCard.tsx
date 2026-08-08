'use client';

import React from 'react';

export interface ProfileData {
  cluster_id: number;
  persona_name: string;
  customer_count: number;
  percentage_of_total: number;
  metrics: {
    avg_recency_days: number;
    avg_frequency_purchases: number;
    avg_monetary_spend: number;
  };
  churn_risk: 'Low' | 'Medium' | 'High' | 'Critical' | string;
  recommended_strategy: string;
}

interface ProfileCardProps {
  profile: ProfileData;
}

export default function ProfileCard({ profile }: ProfileCardProps) {
  const getRiskBadgeColor = (risk: string) => {
    switch (risk.toLowerCase()) {
      case 'low':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'medium':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'high':
        return 'bg-orange-500/10 text-orange-400 border-orange-500/30';
      case 'critical':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-xl transition-all hover:border-slate-700">
      <div>
        {/* Header: Cluster ID & Persona */}
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Cluster {profile.cluster_id}
            </span>
            <h4 className="mt-1 text-xl font-bold text-slate-100">
              {profile.persona_name}
            </h4>
          </div>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${getRiskBadgeColor(
              profile.churn_risk
            )}`}
          >
            {profile.churn_risk} Risk
          </span>
        </div>

        {/* Customer Volume & Share */}
        <div className="mt-4 flex items-center gap-4 text-sm text-slate-400">
          <div>
            <span className="font-semibold text-slate-200">
              {profile.customer_count.toLocaleString()}
            </span>{' '}
            Customers
          </div>
          <div className="h-1 w-1 rounded-full bg-slate-600" />
          <div>
            <span className="font-semibold text-indigo-400">
              {profile.percentage_of_total}%
            </span>{' '}
            Share
          </div>
        </div>

        {/* RFM Averages Grid */}
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-lg bg-slate-950/60 p-3 text-center border border-slate-800/80">
          <div>
            <div className="text-xs text-slate-500">Avg Recency</div>
            <div className="mt-1 text-sm font-bold text-slate-200">
              {profile.metrics.avg_recency_days}d
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Avg Freq</div>
            <div className="mt-1 text-sm font-bold text-slate-200">
              {profile.metrics.avg_frequency_purchases}x
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Avg Spend</div>
            <div className="mt-1 text-sm font-bold text-emerald-400">
              ${profile.metrics.avg_monetary_spend.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Business Strategy */}
      <div className="mt-5 border-t border-slate-800/80 pt-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Recommended Strategy
        </span>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          {profile.recommended_strategy}
        </p>
      </div>
    </div>
  );
}