import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

const ActiveWorkoutContext = createContext(null);
const DRAFT_STORAGE_KEY = 'ironlog_active_session_draft_v1';

function makeId() {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeKey(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function defaultWorkoutTitle() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Morning Gym Session';
  if (hour < 17) return 'Afternoon Gym Session';
  return 'Evening Gym Session';
}

export function formatDuration(totalSeconds = 0) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function ActiveWorkoutProvider({ children }) {
  const { user } = useAuth();

  const [session, setSession] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lastPerformanceMap, setLastPerformanceMap] = useState({});
  const [restTimer, setRestTimer] = useState({ active: false, remaining: 0, duration: 90, endsAt: null });

  // Persist draft automatically
  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [session]);

  // Clear draft if user logs out and draft belonged to another user
  useEffect(() => {
    if (user && session?.ownerId && session.ownerId !== user.id) {
      setSession(null);
      setLastPerformanceMap({});
    }
  }, [user, session?.ownerId]);

  // Live workout stopwatch tick
  useEffect(() => {
    if (!session) {
      setElapsedSeconds(0);
      return undefined;
    }

    const computeElapsed = () => {
      const base = Number(session.accumulatedSeconds) || 0;
      if (session.isPaused || !session.lastResumedAt) return base;
      const delta = Math.max(0, Math.floor((Date.now() - session.lastResumedAt) / 1000));
      return base + delta;
    };

    setElapsedSeconds(computeElapsed());
    if (session.isPaused) return undefined;

    const timer = setInterval(() => {
      setElapsedSeconds(computeElapsed());
    }, 1000);

    return () => clearInterval(timer);
  }, [session]);

  // Quick between-set rest countdown timer
  useEffect(() => {
    if (!restTimer.active || !restTimer.endsAt) return undefined;

    const tick = () => {
      const left = Math.max(0, Math.ceil((restTimer.endsAt - Date.now()) / 1000));
      if (left <= 0) {
        setRestTimer((prev) => ({ ...prev, active: false, remaining: 0, endsAt: null }));
      } else {
        setRestTimer((prev) => ({ ...prev, remaining: left }));
      }
    };

    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [restTimer.active, restTimer.endsAt]);

  const startRestTimer = useCallback((seconds = 90) => {
    setRestTimer({
      active: true,
      duration: seconds,
      remaining: seconds,
      endsAt: Date.now() + seconds * 1000
    });
  }, []);

  const stopRestTimer = useCallback(() => {
    setRestTimer({ active: false, remaining: 0, duration: 90, endsAt: null });
  }, []);

  // Fetch historical "Last Session" sets whenever exercise names change
  const exerciseNamesSignature = useMemo(() => {
    if (!session?.exercises?.length) return '';
    return Array.from(new Set(session.exercises.map((e) => e.name))).join('|');
  }, [session?.exercises]);

  useEffect(() => {
    if (!user || !exerciseNamesSignature) return;
    const names = exerciseNamesSignature.split('|').filter(Boolean);

    let cancelled = false;
    api.workouts
      .lastPerformance(names)
      .then(({ history }) => {
        if (!cancelled && history) {
          setLastPerformanceMap((prev) => ({ ...prev, ...history }));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [user, exerciseNamesSignature]);

  const startBlankWorkout = useCallback(
    (customTitle) => {
      setSession({
        ownerId: user?.id || null,
        editingWorkoutId: null,
        title: customTitle || defaultWorkoutTitle(),
        date: new Date().toISOString(),
        sessionNotes: '',
        accumulatedSeconds: 0,
        lastResumedAt: Date.now(),
        isPaused: false,
        exercises: []
      });
    },
    [user?.id]
  );

  const startTemplateWorkout = useCallback(
    async (template) => {
      let perf = {};
      try {
        const names = template.exercises.map((e) => e.name);
        const res = await api.workouts.lastPerformance(names);
        perf = res.history || {};
        setLastPerformanceMap((prev) => ({ ...prev, ...perf }));
      } catch {
        // fallback if no history yet
      }

      const exercises = template.exercises.map((item) => {
        const key = normalizeKey(item.name);
        const prevData = perf[key];
        const count = item.defaultSets || 3;

        const sets = Array.from({ length: count }, (_, idx) => {
          const prevSet = prevData?.lastSets?.[idx] || prevData?.lastSets?.[prevData.lastSets.length - 1];
          return {
            id: makeId(),
            setNumber: idx + 1,
            weight: prevSet ? prevSet.weight : '',
            reps: prevSet ? prevSet.reps : 10,
            isWarmup: false,
            completed: false
          };
        });

        return {
          id: makeId(),
          name: item.name,
          muscleGroup: item.muscleGroup || 'Other',
          notes: '',
          sets
        };
      });

      setSession({
        ownerId: user?.id || null,
        editingWorkoutId: null,
        title: template.title,
        date: new Date().toISOString(),
        sessionNotes: '',
        accumulatedSeconds: 0,
        lastResumedAt: Date.now(),
        isPaused: false,
        exercises
      });
    },
    [user?.id]
  );

  const startRepeatWorkout = useCallback(
    (pastWorkout) => {
      const exercises = (pastWorkout.exercises || []).map((ex) => ({
        id: makeId(),
        name: ex.name,
        muscleGroup: ex.muscleGroup || 'Other',
        notes: ex.notes || '',
        sets: (ex.sets || []).map((s, idx) => ({
          id: makeId(),
          setNumber: idx + 1,
          weight: s.weight ?? '',
          reps: s.reps ?? '',
          isWarmup: Boolean(s.isWarmup),
          completed: false
        }))
      }));

      setSession({
        ownerId: user?.id || null,
        editingWorkoutId: null,
        title: pastWorkout.title || defaultWorkoutTitle(),
        date: new Date().toISOString(),
        sessionNotes: '',
        accumulatedSeconds: 0,
        lastResumedAt: Date.now(),
        isPaused: false,
        exercises
      });
    },
    [user?.id]
  );

  const startEditWorkout = useCallback(
    (existingWorkout) => {
      const exercises = (existingWorkout.exercises || []).map((ex) => ({
        id: makeId(),
        name: ex.name,
        muscleGroup: ex.muscleGroup || 'Other',
        notes: ex.notes || '',
        sets: (ex.sets || []).map((s, idx) => ({
          id: makeId(),
          setNumber: idx + 1,
          weight: s.weight ?? 0,
          reps: s.reps ?? 0,
          isWarmup: Boolean(s.isWarmup),
          completed: s.completed !== false
        }))
      }));

      setSession({
        ownerId: user?.id || null,
        editingWorkoutId: existingWorkout._id,
        title: existingWorkout.title || 'Gym Session',
        date: existingWorkout.date || new Date().toISOString(),
        sessionNotes: existingWorkout.sessionNotes || '',
        accumulatedSeconds: Number(existingWorkout.durationSeconds) || 0,
        lastResumedAt: null,
        isPaused: true,
        exercises
      });
    },
    [user?.id]
  );

  const togglePause = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev;
      if (prev.isPaused) {
        return {
          ...prev,
          isPaused: false,
          lastResumedAt: Date.now()
        };
      }
      const delta = prev.lastResumedAt ? Math.max(0, Math.floor((Date.now() - prev.lastResumedAt) / 1000)) : 0;
      return {
        ...prev,
        isPaused: true,
        accumulatedSeconds: (Number(prev.accumulatedSeconds) || 0) + delta,
        lastResumedAt: null
      };
    });
  }, []);

  const updateMeta = useCallback((patch) => {
    setSession((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const addExercise = useCallback(
    async ({ name, muscleGroup = 'Other' }) => {
      const cleanName = String(name || '').trim();
      if (!cleanName) return;

      const key = normalizeKey(cleanName);
      let prevInfo = lastPerformanceMap[key];

      if (!prevInfo && user) {
        try {
          const { history } = await api.workouts.lastPerformance([cleanName]);
          if (history?.[key]) {
            prevInfo = history[key];
            setLastPerformanceMap((prev) => ({ ...prev, ...history }));
          }
        } catch {
          // ignore
        }
      }

      const firstPrev = prevInfo?.lastSets?.[0];
      const initialSet = {
        id: makeId(),
        setNumber: 1,
        weight: firstPrev ? firstPrev.weight : '',
        reps: firstPrev ? firstPrev.reps : 10,
        isWarmup: false,
        completed: false
      };

      setSession((prev) => {
        const base =
          prev ||
          ({
            ownerId: user?.id || null,
            editingWorkoutId: null,
            title: defaultWorkoutTitle(),
            date: new Date().toISOString(),
            sessionNotes: '',
            accumulatedSeconds: 0,
            lastResumedAt: Date.now(),
            isPaused: false,
            exercises: []
          });

        return {
          ...base,
          exercises: [
            ...base.exercises,
            {
              id: makeId(),
              name: cleanName,
              muscleGroup,
              notes: '',
              sets: [initialSet]
            }
          ]
        };
      });
    },
    [lastPerformanceMap, user]
  );

  const removeExercise = useCallback((exerciseId) => {
    setSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.filter((ex) => ex.id !== exerciseId)
      };
    });
  }, []);

  const moveExercise = useCallback((exerciseId, direction) => {
    setSession((prev) => {
      if (!prev) return prev;
      const idx = prev.exercises.findIndex((e) => e.id === exerciseId);
      if (idx === -1) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.exercises.length) return prev;
      const next = [...prev.exercises];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, exercises: next };
    });
  }, []);

  const updateExerciseNotes = useCallback((exerciseId, notes) => {
    setSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => (ex.id === exerciseId ? { ...ex, notes } : ex))
      };
    });
  }, []);

  const addSet = useCallback(
    (exerciseId) => {
      setSession((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          exercises: prev.exercises.map((ex) => {
            if (ex.id !== exerciseId) return ex;
            const nextIdx = ex.sets.length;
            const lastSet = ex.sets[ex.sets.length - 1];
            const prevHistory = lastPerformanceMap[normalizeKey(ex.name)]?.lastSets?.[nextIdx];

            return {
              ...ex,
              sets: [
                ...ex.sets,
                {
                  id: makeId(),
                  setNumber: nextIdx + 1,
                  weight:
                    lastSet && lastSet.weight !== ''
                      ? lastSet.weight
                      : prevHistory
                        ? prevHistory.weight
                        : '',
                  reps:
                    lastSet && lastSet.reps !== ''
                      ? lastSet.reps
                      : prevHistory
                        ? prevHistory.reps
                        : 10,
                  isWarmup: false,
                  completed: false
                }
              ]
            };
          })
        };
      });
    },
    [lastPerformanceMap]
  );

  const updateSet = useCallback((exerciseId, setId, patch) => {
    setSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          return {
            ...ex,
            sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s))
          };
        })
      };
    });
  }, []);

  const stepSetWeight = useCallback((exerciseId, setId, delta) => {
    setSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          return {
            ...ex,
            sets: ex.sets.map((s) => {
              if (s.id !== setId) return s;
              const current = Number(s.weight) || 0;
              const updated = Math.max(0, Math.round((current + delta) * 100) / 100);
              return { ...s, weight: updated };
            })
          };
        })
      };
    });
  }, []);

  const toggleSetCompleted = useCallback(
    (exerciseId, setId, autoRest = true) => {
      let becameCompleted = false;
      setSession((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          exercises: prev.exercises.map((ex) => {
            if (ex.id !== exerciseId) return ex;
            return {
              ...ex,
              sets: ex.sets.map((s) => {
                if (s.id !== setId) return s;
                becameCompleted = !s.completed;
                return { ...s, completed: !s.completed };
              })
            };
          })
        };
      });
      if (becameCompleted && autoRest) {
        startRestTimer(90);
      }
    },
    [startRestTimer]
  );

  const removeSet = useCallback((exerciseId, setId) => {
    setSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const filtered = ex.sets
            .filter((s) => s.id !== setId)
            .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
          return { ...ex, sets: filtered };
        })
      };
    });
  }, []);

  const discardWorkout = useCallback(() => {
    setSession(null);
    stopRestTimer();
  }, [stopRestTimer]);

  const saveWorkout = useCallback(async () => {
    if (!session) throw new Error('No active workout session.');

    // If user entered weights/reps on sets without ticking checkmark, count sets that have reps > 0 as completed unless explicitly left empty
    const cleanedExercises = session.exercises
      .filter((ex) => String(ex.name || '').trim())
      .map((ex) => {
        const anyExplicitCheck = ex.sets.some((s) => s.completed);
        return {
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          notes: ex.notes || '',
          sets: ex.sets
            .filter((s) => Number(s.reps) > 0 || Number(s.weight) > 0 || s.completed)
            .map((s, idx) => ({
              setNumber: idx + 1,
              weight: Number(s.weight) || 0,
              reps: Number(s.reps) || 0,
              isWarmup: Boolean(s.isWarmup),
              completed: anyExplicitCheck ? Boolean(s.completed) : Number(s.reps) > 0
            }))
        };
      })
      .filter((ex) => ex.sets.length > 0);

    if (cleanedExercises.length === 0) {
      throw new Error('Log at least one set with reps before finishing your workout.');
    }

    const payload = {
      title: session.title || 'Gym Session',
      date: session.date || new Date().toISOString(),
      durationSeconds: elapsedSeconds,
      sessionNotes: session.sessionNotes || '',
      exercises: cleanedExercises
    };

    const result = session.editingWorkoutId
      ? await api.workouts.update(session.editingWorkoutId, payload)
      : await api.workouts.create(payload);

    setSession(null);
    stopRestTimer();
    return result;
  }, [session, elapsedSeconds, stopRestTimer]);

  const liveStats = useMemo(() => {
    if (!session) {
      return { totalVolume: 0, completedSets: 0, totalSets: 0, exerciseCount: 0 };
    }
    let totalVolume = 0;
    let completedSets = 0;
    let totalSets = 0;

    for (const ex of session.exercises) {
      for (const s of ex.sets) {
        totalSets += 1;
        if (s.completed) {
          completedSets += 1;
          if (!s.isWarmup) {
            totalVolume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
          }
        }
      }
    }

    return {
      totalVolume: Math.round(totalVolume * 10) / 10,
      completedSets,
      totalSets,
      exerciseCount: session.exercises.length
    };
  }, [session]);

  const getPreviousForExercise = useCallback(
    (name) => {
      return lastPerformanceMap[normalizeKey(name)] || null;
    },
    [lastPerformanceMap]
  );

  return (
    <ActiveWorkoutContext.Provider
      value={{
        session,
        elapsedSeconds,
        liveStats,
        restTimer,
        startRestTimer,
        stopRestTimer,
        startBlankWorkout,
        startTemplateWorkout,
        startRepeatWorkout,
        startEditWorkout,
        togglePause,
        updateMeta,
        addExercise,
        removeExercise,
        moveExercise,
        updateExerciseNotes,
        addSet,
        updateSet,
        stepSetWeight,
        toggleSetCompleted,
        removeSet,
        discardWorkout,
        saveWorkout,
        getPreviousForExercise
      }}
    >
      {children}
    </ActiveWorkoutContext.Provider>
  );
}

export function useActiveWorkout() {
  const ctx = useContext(ActiveWorkoutContext);
  if (!ctx) {
    throw new Error('useActiveWorkout must be used inside ActiveWorkoutProvider');
  }
  return ctx;
}
