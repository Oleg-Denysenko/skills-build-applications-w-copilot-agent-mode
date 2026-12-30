import { CapabilityCard } from './CapabilityCard.js';

const seededUserEmail = 'mona@example.com';

export default function Workouts() {
  const path = `/api/workouts/suggestions/${encodeURIComponent(seededUserEmail)}`;
  return <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." path={path} responseKey="suggestions" emptyText="No workout suggestions yet." />;
}
