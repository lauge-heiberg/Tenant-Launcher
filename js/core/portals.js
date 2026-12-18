'use strict';
/* Portal definitions and URL builder. Add or edit portals here. */

/* ---------- portals/portalConfig + urlBuilder ---------- */

// The one place portals are defined. Placeholders: {tenant} = tenant.id, {domain} = tenant.domain
const PORTALS = [
  { id: 'entra',    name: 'Entra ID',         url: 'https://entra.microsoft.com/{tenant}/#blade/Microsoft_AAD_UsersAndTenants/UserManagementMenuBlade/menuId/AllUsers' },
  { id: 'intune',   name: 'Intune',           url: 'https://endpoint.microsoft.com/{tenant}' },
  { id: 'exchange', name: 'Exchange',         url: 'https://admin.cloud.microsoft/exchange?delegatedOrg={domain}#/' },
  { id: 'm365',     name: '365 Admin Center', url: 'https://admin.microsoft.com/AdminPortal/Home?switchtenantid={tenant}#/homepage' },
  { id: 'sharepoint', name: 'SharePoint',     url: 'https://portal.office.com/Partner/BeginClientSession.aspx?CTID={tenant}&CSDEST=SharePoint' },
  { id: 'partner',  name: 'Partner Center',   url: 'https://partner.microsoft.com/dashboard/v2/customers/{tenant}/servicemanagementpage' },
  { id: 'teams',    name: 'Teams Admin Center', url: 'https://admin.teams.microsoft.com/?delegatedOrg={domain}' },
];
const PLACEHOLDER_VALUES = { tenant: (t) => t.id, domain: (t) => t.domain };

function validatePortals(list) {
  const portals = [], errors = [], seen = new Set();
  (Array.isArray(list) ? list : []).forEach((p, i) => {
    const label = p && p.name ? `"${p.name}"` : `#${i + 1}`;
    if (!p || typeof p.id !== 'string' || !p.id) return errors.push(`Portal ${label} has no id.`);
    if (typeof p.name !== 'string' || !p.name.trim()) return errors.push(`Portal ${p.id} has no name.`);
    if (seen.has(p.id)) return errors.push(`Portal id "${p.id}" is used twice.`);
    if (typeof p.url !== 'string') return errors.push(`Portal ${label} has no URL.`);
    const names = [...p.url.matchAll(/\{([^}]*)\}/g)].map((m) => m[1]);
    const unknown = names.filter((n) => !(n in PLACEHOLDER_VALUES));
    if (unknown.length) return errors.push(`Portal ${label} uses unknown placeholder {${unknown[0]}}.`);
    let host;
    try {
      const u = new URL(p.url.replace(/\{\w+\}/g, 'x'));
      if (u.protocol !== 'https:') throw new Error('not https');
      host = u.host;
    } catch (e) { return errors.push(`Portal ${label} has an invalid URL.`); }
    seen.add(p.id);
    portals.push({ id: p.id, name: p.name.trim(), url: p.url, needs: [...new Set(names)], host });
  });
  return { portals, errors };
}

// Replaces EVERY placeholder occurrence, URL-encoding each value.
function buildPortalUrl(portal, tenant) {
  for (const need of portal.needs) {
    const v = PLACEHOLDER_VALUES[need](tenant);
    if (!v) {
      return { ok: false, reason: need === 'domain'
        ? `${portal.name} needs the customer's domain, and ${tenant.name} has none in the CSV.`
        : `${portal.name} needs a tenant ID, and ${tenant.name} has none.` };
    }
  }
  const url = portal.url.replace(/\{(\w+)\}/g, (_, n) => encodeURIComponent(PLACEHOLDER_VALUES[n](tenant)));
  try {
    if (new URL(url).protocol !== 'https:') throw new Error('protocol');
  } catch (e) { return { ok: false, reason: `The URL for ${portal.name} could not be built.` }; }
  return { ok: true, url };
}
