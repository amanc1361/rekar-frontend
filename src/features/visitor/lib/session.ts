// Phase 4: Visitor PWA — client-side token storage
// چون این یک PWA است (بدون SSR auth)، token را در localStorage نگه می‌داریم.

const TOKEN_KEY = 'rekar_visitor_token';
const AGENT_KEY = 'rekar_visitor_agent';

export type VisitorAgentInfo = {
  id: string;
  name: string;
  code: string;
  agent_type: string;
  tenant_id: string;
};

export function getVisitorToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getVisitorAgent(): VisitorAgentInfo | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(AGENT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as VisitorAgentInfo;
  } catch {
    return null;
  }
}

export function setVisitorSession(token: string, agent: VisitorAgentInfo): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(AGENT_KEY, JSON.stringify(agent));
}

export function clearVisitorSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(AGENT_KEY);
}

export function isVisitorLoggedIn(): boolean {
  return getVisitorToken() !== null && getVisitorAgent() !== null;
}
