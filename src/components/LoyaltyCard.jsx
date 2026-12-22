import React from 'react';
import { Link } from 'react-router-dom';
import { Gift, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function LoyaltyCard({ loyalty, compact = false }) {
  const completed = Math.min(6, Number(loyalty?.completedBookings || 0));
  const isEligible = Boolean(loyalty?.rewardEligible) || completed >= 6;
  const remaining = Math.max(0, 6 - completed);
  const progressPct = Math.round((completed / 6) * 100);

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border p-6 sm:p-8 ${
        isEligible
          ? 'border-brandYellow-400 bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 text-white shadow-glow'
          : 'border-navy-200 bg-gradient-to-br from-navy-900 to-navy-800 text-white shadow-card-hover'
      }`}
    >
      <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brandYellow-400/15 blur-3xl" />

      <div className="relative flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brandYellow-400/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brandYellow-300">
              <Gift className="h-3.5 w-3.5" />
              AYYAGARU REWARDS
            </div>
            <h3 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
              {isEligible ? (
                <span className="text-brandYellow-400">🎉 CONGRATULATIONS!</span>
              ) : (
                'Book 6 Times – Get 2 Hours FREE!'
              )}
            </h3>
            <p className="mt-1.5 max-w-xl text-sm text-navy-200">
              {isEligible
                ? 'You have successfully completed 6 bookings! You have unlocked 2 HOURS FREE on your next booking!'
                : `Complete ${remaining} more paid booking${
                    remaining === 1 ? '' : 's'
                  } and unlock your FREE 2 HOURS on your 7th booking!`}
            </p>
          </div>

          <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-brandYellow-400/40 bg-brandYellow-400/15 text-center">
            <span className="font-display text-2xl font-extrabold leading-none text-brandYellow-400">
              {completed}/6
            </span>
            <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-navy-200">
              Bookings
            </span>
          </div>
        </div>

        {/* Visual Block Progress Bar (■■■■□□) */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-6 gap-2">
            {[1, 2, 3, 4, 5, 6].map((slot) => {
              const filled = slot <= completed;
              return (
                <div
                  key={slot}
                  className={`flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition-all duration-300 ${
                    filled
                      ? 'border-brandYellow-300 bg-brandYellow-400 text-navy-900 shadow-lg shadow-brandYellow-400/20'
                      : 'border-white/15 bg-white/5 text-navy-300'
                  }`}
                >
                  {filled ? <CheckCircle2 className="h-4 w-4" /> : slot}
                </div>
              );
            })}
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brandYellow-400 to-amber-300 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Stats Row */}
        {!compact && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[11px] font-medium text-navy-300">Completed Bookings</div>
              <div className="mt-1 font-display text-lg font-extrabold text-white">{completed}/6</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[11px] font-medium text-navy-300">Remaining</div>
              <div className="mt-1 font-display text-lg font-extrabold text-white">{remaining}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[11px] font-medium text-navy-300">Next Reward</div>
              <div className="mt-1 font-display text-lg font-extrabold text-brandYellow-400">
                2 HRS FREE
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[11px] font-medium text-navy-300">Rewards Redeemed</div>
              <div className="mt-1 font-display text-lg font-extrabold text-white">
                {Number(loyalty?.totalRewardsRedeemed || 0)}
              </div>
            </div>
          </div>
        )}

        {/* Action CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs text-navy-300">
            <Sparkles className="h-4 w-4 text-brandYellow-400" />
            <span>Additional 2 rental hours free on your 7th booking (counter resets after use).</span>
          </div>
          {isEligible ? (
            <Link to="/book?claimReward=true" className="btn-primary">
              CLAIM YOUR FREE 2 HOURS
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link to="/book" className="btn-outline-light">
              Book Now & Earn Progress
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
