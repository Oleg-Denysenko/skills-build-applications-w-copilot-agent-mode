import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function objectId(value: unknown, field: string) {
  if (typeof value !== 'string' || !/^[0-9a-fA-F]{24}$/.test(value)) {
    throw httpError(`${field} must be a valid ObjectId`, 400);
  }
  return new mongoose.Types.ObjectId(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError('Activity input is required', 400);
  }
  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  const user = objectId(userId, 'userId');
  const team = objectId(teamId, 'teamId');
  if (typeof type !== 'string' || type.trim().length === 0) {
    throw httpError('type is required', 400);
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw httpError('minutes must be a positive number', 400);
  }
  const [userRecord, teamExists] = await Promise.all([
    User.findById(user).select('team').lean(),
    Team.exists({ _id: team }),
  ]);
  if (!userRecord) throw httpError('User not found', 404);
  if (!teamExists) throw httpError('Team not found', 404);
  if (!userRecord.team || userRecord.team.toString() !== team.toString()) {
    throw httpError('User does not belong to team', 400);
  }
  return Activity.create({
    user,
    team,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError('Team input is required', 400);
  }
  const { name, mascot, members } = input as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw httpError('name is required', 400);
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw httpError('mascot is required', 400);
  }
  if (members !== undefined && !Array.isArray(members)) {
    throw httpError('members must be an array', 400);
  }
  const requestedIds = (members ?? []).map((member, index) => objectId(member, `members[${index}]`));
  const memberIds = [...new Map(requestedIds.map((id) => [id.toString(), id])).values()];
  const foundMembers = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
  if (foundMembers.length !== memberIds.length) {
    throw httpError('One or more members not found', 404);
  }
  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map((entry) => entry._id) } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));
  const entries: Array<{ teamName: string; totalPoints: number }> = [];
  for (const entry of totals) {
    const teamName = teamNames.get(entry._id.toString());
    if (teamName) entries.push({ teamName, totalPoints: entry.totalPoints });
  }
  entries.sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName));
  return entries.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError('User not found', 404);
  const activity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const focusByActivity: Record<string, string> = {
    run: 'endurance',
    cycle: 'endurance',
    walk: 'endurance',
    strength: 'strength',
  };
  const focus = (activity && focusByActivity[activity.type]) ?? user.fitnessGoal;
  const workouts = await Workout.find({ focus }).lean();
  const reason = activity
    ? `Matches your ${activity.type} activity and ${focus} focus.`
    : `Matches your ${focus} fitness goal.`;
  return workouts.map((workout) => ({ ...workout, reason }));
}

export { User };
