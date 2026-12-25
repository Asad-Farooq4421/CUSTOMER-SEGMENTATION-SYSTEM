import { Group } from '../lib/api';
import { groupColour, groupNumber, percent, whole } from '../lib/format';

export function GroupBadge({ cluster }: { cluster: number }) {
  return (
    <span
      className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-bold text-deep"
      style={{ backgroundColor: groupColour(cluster) }}
    >
      {groupNumber(cluster)}
    </span>
  );
}

/** A table on wide screens. On phones each row becomes a block with its own labels. */
export default function GroupTable({ groups }: { groups: Group[] }) {
  const cell = 'flex justify-between gap-4 py-1 lg:table-cell lg:px-3 lg:py-4 lg:text-right lg:align-top';
  const label = 'text-small lg:hidden';

  return (
    <table className="block w-full text-[15px] lg:table">
      <thead className="hidden text-sm text-small lg:table-header-group">
        <tr className="border-b border-line text-right">
          <th className="py-3 pr-3 text-left font-medium">Group</th>
          <th className="px-3 py-3 font-medium">Customers</th>
          <th className="px-3 py-3 font-medium">Days since last order</th>
          <th className="px-3 py-3 font-medium">Orders</th>
          <th className="px-3 py-3 font-medium">Spend</th>
          <th className="py-3 pl-6 text-left font-medium">Suggested action</th>
        </tr>
      </thead>
      <tbody className="block lg:table-row-group">
        {groups.map((group) => (
          <tr key={group.cluster} className="block border-b border-line py-4 last:border-0 lg:table-row lg:py-0">
            <td className="block pb-2 lg:table-cell lg:w-[34%] lg:py-4 lg:pr-3 lg:align-top">
              <div className="flex gap-3">
                <GroupBadge cluster={group.cluster} />
                <div>
                  <p className="font-bold">{group.name}</p>
                  <p className="mt-1 text-sm text-small">{group.reason}</p>
                </div>
              </div>
            </td>
            <td className={cell}>
              <span className={label}>Customers</span>
              <span>
                {whole(group.customers)}
                <span className="ml-2 text-small lg:ml-0 lg:block lg:text-sm">{percent(group.share)}</span>
              </span>
            </td>
            <td className={cell}>
              <span className={label}>Average days since last order</span>
              {whole(group.avg_recency)}
            </td>
            <td className={cell}>
              <span className={label}>Average orders</span>
              {group.avg_frequency.toFixed(1)}
            </td>
            <td className={cell}>
              <span className={label}>Average spend</span>
              {whole(group.avg_spend)}
            </td>
            <td className="block pt-2 text-soft lg:table-cell lg:w-[24%] lg:py-4 lg:pl-6 lg:align-top">
              {group.action}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
