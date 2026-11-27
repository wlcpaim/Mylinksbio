import { createClient } from '@supabase/supabase-js';
export function createGeneratedAppClient(url: string, key: string, projectId: string) {
  if (!url || !key || !/^[0-9a-f-]{36}$/i.test(projectId)) throw new Error('Configuração do app incompleta');
  const prefix = 'wlc_' + projectId.replace(/-/g, '') + '_';
  const client = createClient(url, key, { global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith('sb_') && headers.get('Authorization') === 'Bearer ' + key) headers.delete('Authorization');
    headers.set('apikey', key);
    return fetch(input, { ...init, headers });
  } } });
  return {
    auth: client.auth,
    from: (table: string) => {
      if (!/^[a-z][a-z0-9_]{0,25}$/.test(table)) throw new Error('Tabela inválida');
      return client.from(prefix + table);
    },
    rpc: (name: 'claim_generated_app_admin' | 'generated_app_role') => client.rpc(name, { p_project_id: projectId }),
  };
}
