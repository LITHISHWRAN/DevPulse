import { useMemo } from 'react';

const CELL_SIZE = 11;
const CELL_GAP = 2;
const WEEKS = 52;

const COLORS = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'];

function getColor(count) {
  if (!count || count === 0) return COLORS[0];
  if (count <= 2) return COLORS[1];
  if (count <= 5) return COLORS[2];
  if (count <= 10) return COLORS[3];
  return COLORS[4];
}

function getDaysArray() {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Go back to last Sunday 52 weeks ago
  const start = new Date(today);
  start.setDate(start.getDate() - (WEEKS * 7) + 1);
  // Align to Sunday
  start.setDate(start.getDate() - start.getDay());

  const cur = new Date(start);
  while (cur <= today) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

export default function Heatmap({ data }) {
  const days = useMemo(() => getDaysArray(), []);

  // Build weeks: array of 7-day arrays
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  // Month labels
  const monthLabels = [];
  weeks.forEach((week, wi) => {
    const firstDay = week[0];
    if (wi === 0 || firstDay.getDate() <= 7) {
      if (wi === 0 || monthLabels[monthLabels.length - 1]?.month !== firstDay.getMonth()) {
        monthLabels.push({ x: wi, month: firstDay.getMonth() });
      }
    }
  });

  const svgWidth = weeks.length * (CELL_SIZE + CELL_GAP) + 32;
  const svgHeight = 7 * (CELL_SIZE + CELL_GAP) + 30;

  return (
    <div style={styles.wrapper}>
      <h3 style={styles.title}>Contribution Activity</h3>
      <div style={{ overflowX: 'auto' }}>
        <svg width={svgWidth} height={svgHeight} style={{ display: 'block' }}>
          {/* Month labels */}
          {monthLabels.map(({ x, month }, i) => (
            <text
              key={i}
              x={32 + x * (CELL_SIZE + CELL_GAP)}
              y={12}
              fill="#7d8590"
              fontSize="10"
            >
              {MONTH_NAMES[month]}
            </text>
          ))}

          {/* Day labels */}
          {DAY_LABELS.map((label, di) => (
            label ? (
              <text key={di} x={0} y={20 + di * (CELL_SIZE + CELL_GAP) + CELL_SIZE} fill="#7d8590" fontSize="9">
                {label}
              </text>
            ) : null
          ))}

          {/* Cells */}
          {weeks.map((week, wi) =>
            week.map((day, di) => {
              const dateStr = day.toISOString().split('T')[0];
              const count = data?.[dateStr] || 0;
              const x = 32 + wi * (CELL_SIZE + CELL_GAP);
              const y = 18 + di * (CELL_SIZE + CELL_GAP);

              return (
                <g key={dateStr}>
                  <rect
                    x={x}
                    y={y}
                    width={CELL_SIZE}
                    height={CELL_SIZE}
                    rx={2}
                    fill={getColor(count)}
                    style={{ cursor: 'pointer' }}
                  >
                    <title>{`${dateStr}: ${count} commit${count !== 1 ? 's' : ''}`}</title>
                  </rect>
                </g>
              );
            })
          )}
        </svg>
      </div>

      {/* Legend */}
      <div style={styles.legend}>
        <span style={styles.legendText}>Less</span>
        {COLORS.map((c, i) => (
          <div key={i} style={{ ...styles.legendCell, background: c }} />
        ))}
        <span style={styles.legendText}>More</span>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    background: '#161b22', border: '1px solid #30363d',
    borderRadius: 12, padding: '24px',
  },
  title: { color: '#e6edf3', fontSize: 16, fontWeight: 600, margin: '0 0 16px' },
  legend: { display: 'flex', alignItems: 'center', gap: 4, marginTop: 8, justifyContent: 'flex-end' },
  legendCell: { width: 11, height: 11, borderRadius: 2 },
  legendText: { color: '#7d8590', fontSize: 11 },
};