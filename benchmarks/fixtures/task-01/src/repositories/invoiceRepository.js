export async function listTeamInvoices(db, teamId, options = {}) {
  const limit = options.limit ?? 20;
  const offset = options.offset ?? 0;

  const invoices = await db.findMany(
    'invoices',
    (row) => row.team_id === teamId,
    {
      sort: (a, b) => b.issued_at.localeCompare(a.issued_at),
      limit,
      offset,
    },
    'SELECT * FROM invoices WHERE team_id = $1 ORDER BY issued_at DESC LIMIT $2 OFFSET $3',
    [teamId, limit, offset],
  );

  const hydrated = [];
  for (const invoice of invoices) {
    const items = await db.findMany(
      'invoice_items',
      (item) => item.invoice_id === invoice.id,
      {
        sort: (a, b) => a.id.localeCompare(b.id),
      },
      'SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY id ASC',
      [invoice.id],
    );
    hydrated.push({
      ...invoice,
      items,
    });
  }

  return hydrated;
}
