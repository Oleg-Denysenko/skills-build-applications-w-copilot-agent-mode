import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

export function loadTeams() {
  return getJson<Record<string, unknown>>('/api/teams');
}

export default function Teams() {
  return <CapabilityCard title="Teams" description="Manage teams and members." load={loadTeams} responseKey="teams" emptyText="No teams yet." />;
}
