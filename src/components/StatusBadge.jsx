import React from 'react';
import { getStatusBadgeClasses } from '../utils/constants';

export default function StatusBadge({ status, className = '' }) {
  const labels = {
    in_progress: 'In Progress',
    eligible: 'Reward Unlocked',
    earned: 'Earned (Unused)',
    redeemed: 'Redeemed',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${getStatusBadgeClasses(
        status
      )} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {labels[status] || status}
    </span>
  );
}
