import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

const seededUserEmail = 'mona@example.com';
const workoutPath = `/api/workouts/suggestions/${encodeURIComponent(seededUserEmail)}`;

export function loadWorkouts() {
  return getJson<Record<string, unknown>>(workoutPath);
}

export default function Workouts() {
  return <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." load={loadWorkouts} responseKey="suggestions" emptyText="No workout suggestions yet!" />;
}
