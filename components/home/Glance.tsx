export type GlanceTile = { value: string; label: string; href?: string };

// A row of big numbers with a line of words under each. A tile with `href`
// is a link to the section that backs the number; without, a plain block.
export default function Glance({ tiles }: { tiles: GlanceTile[] }) {
  return (
    <div className="glance" data-glance>
      {tiles.map((tile) =>
        tile.href ? (
          <a key={tile.label} href={tile.href} className="glance-tile">
            <b>{tile.value}</b>
            {tile.label}
          </a>
        ) : (
          <div key={tile.label} className="glance-tile">
            <b>{tile.value}</b>
            {tile.label}
          </div>
        ),
      )}
    </div>
  );
}
