import { useState, useEffect } from "react";
import { ArrowRight, CheckCircle2, Circle, Clock, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useHeaderData } from "../context/HeaderContext";
import { getRoadmapForRole } from "../data/dummyData";
import { api } from "../services/api";
import ContinueLearningCTA from "./ContinueLearningCTA";
import { trackFunnelEvent } from "../services/posthog";
import useExperiment from "../hooks/useExperiment";

export default function RoadmapList({ roadmapItems: customItems, activeRoadmapId }) {
  const navigate = useNavigate();
  const { addXP, goalLabel = "Backend Developer" } = useHeaderData();

  // A/B tests added 6 Dec 2026 — both live in this same Dashboard card,
  // where the Continue Learning button was changed earlier.
  // Flag: todays-focus-banner — Version B shows a small Today's Focus banner.
  // Flag: up-next-focus — Version B shows only the next 3 topics, with XP.
  const todaysFocusVariant = useExperiment("todays-focus-banner");
  const upNextVariant = useExperiment("up-next-focus");

  const getInitialItems = (goal) => {
    const roadmap = getRoadmapForRole(goal);
    const tasks = [];
    for (const phase of roadmap.phases || []) {
      for (const task of phase.tasks || []) {
        tasks.push({
          id: task._id || task.id,
          title: task.title,
          xp: task.xp,
          completed: task.completed || false,
        });
        if (tasks.length >= 5) break;
      }
      if (tasks.length >= 5) break;
    }
    return tasks;
  };

  const [items, setItems] = useState(() => customItems || getInitialItems(goalLabel));
  const [currentRoadmapId, setCurrentRoadmapId] = useState(activeRoadmapId || null);

  useEffect(() => {
    const savedIds = new Set(JSON.parse(localStorage.getItem("pathai_completed_tasks") || "[]"));

    if (customItems && customItems.length > 0) {
      setItems(customItems.map(t => ({
        ...t,
        completed: Boolean(t.completed || savedIds.has((t.id || t._id)?.toString()) || (t.title && savedIds.has(t.title))),
      })));
      return;
    }

    // Try fetching active roadmap tasks from backend
    api.roadmaps
      .getAll()
      .then((res) => {
        if (res.roadmaps && res.roadmaps.length > 0) {
          const current = res.roadmaps.find((r) => r.isCurrent) || res.roadmaps[0];
          setCurrentRoadmapId(current._id);
          const tasks = [];
          for (const phase of current.phases || []) {
            for (const task of phase.tasks || []) {
              const taskId = (task._id || task.id)?.toString();
              const taskTitle = task.title;
              const isDone = Boolean(task.completed || (taskId && savedIds.has(taskId)) || (taskTitle && savedIds.has(taskTitle)));
              tasks.push({
                id: taskId || taskTitle,
                title: taskTitle,
                xp: task.xp,
                completed: isDone,
              });
              if (tasks.length >= 5) break;
            }
            if (tasks.length >= 5) break;
          }
          if (tasks.length > 0) {
            setItems(tasks);
          }
        } else {
          setItems(getInitialItems(goalLabel));
        }
      })
      .catch(() => {
        setItems(getInitialItems(goalLabel));
      });
  }, [goalLabel, customItems]);

  const toggleItem = async (itemId) => {
    const targetItem = items.find((it) => it.id === itemId || it._id === itemId || it.title === itemId);
    const nextCompleted = !targetItem?.completed;

    setItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId || item._id === itemId || item.title === itemId) {
          return { ...item, completed: nextCompleted };
        }
        return item;
      })
    );

    // Persist completed task ID and Title locally
    const savedIds = new Set(JSON.parse(localStorage.getItem("pathai_completed_tasks") || "[]"));
    const idStr = (itemId || targetItem?.id || targetItem?._id)?.toString();
    const titleStr = targetItem?.title;
    if (nextCompleted) {
      if (idStr) savedIds.add(idStr);
      if (titleStr) savedIds.add(titleStr);
    } else {
      if (idStr) savedIds.delete(idStr);
      if (titleStr) savedIds.delete(titleStr);
    }
    localStorage.setItem("pathai_completed_tasks", JSON.stringify(Array.from(savedIds)));

    if (targetItem) {
      if (nextCompleted) {
        // PostHog funnel event — primary metric of the continue-learning-cta experiment
        trackFunnelEvent("topic_completed", {
          topic_id: targetItem.id || targetItem.title,
          topic_title: targetItem.title,
          xp: targetItem.xp || 50,
          is_first_topic: !items.some((it) => it.completed),
        });
        addXP(targetItem.xp || 50);
      } else {
        addXP(-(targetItem.xp || 50));
      }
    }

    if (currentRoadmapId) {
      try {
        await api.roadmaps.toggleTask(currentRoadmapId, itemId);
      } catch (err) {
        console.warn("Backend task toggle fallback:", err.message);
      }
    }
  };

  return (
    <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xs">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            Up Next on Your Roadmap
          </h3>
          <p className="text-xs text-gray-500">Click any topic to complete it and earn XP</p>
        </div>
        <button
          onClick={() => navigate("/roadmap")}
          className="flex items-center gap-1.5 rounded-full bg-violet-50 px-3.5 py-1.5 text-xs font-semibold text-violet-600 hover:bg-violet-100 transition-all"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* A/B test (flag: todays-focus-banner) — Version B only.
          Small banner in this same card: today's one focus topic, with a
          Start button that takes the learner to the Study Planner timer.
          Primary metric: study_session_completed (fired in StudyPlanner). */}
      {todaysFocusVariant === "test" && items.find((it) => !it.completed) && (
        <div className="mb-4 flex items-center gap-4 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-600">
            <Target className="h-5 w-5 text-white" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-violet-500">
              Today's Focus
            </span>
            <span className="block truncate text-sm font-bold text-gray-900">
              {items.find((it) => !it.completed).title}
            </span>
            <span className="flex items-center gap-1 text-xs font-medium text-gray-500">
              <Clock className="h-3.5 w-3.5" /> One focused session · +{items.find((it) => !it.completed).xp} XP
            </span>
          </span>
          <button
            onClick={() => {
              const topic = items.find((it) => !it.completed);
              trackFunnelEvent("todays_focus_clicked", {
                topic_id: topic.id || topic.title,
                xp: topic.xp || 50,
                experiment: "todays-focus-banner",
                variant: "test",
              });
              navigate("/study-planner");
            }}
            className="shrink-0 rounded-full bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-violet-700 active:scale-[0.98]"
          >
            Start session
          </button>
        </div>
      )}

      {/* A/B test (flag: continue-learning-cta) — renders only for Version B */}
      <div className="mb-4">
        <ContinueLearningCTA
          nextTopic={items.find((it) => !it.completed)}
          onContinue={(topic) => toggleItem(topic.id)}
        />
      </div>

      {/* A/B test (flag: up-next-focus) — Version B shows only the next 3
          topics so the list feels doable; Version A shows the full list. */}
      {upNextVariant === "test" && items.length > 3 && (
        <p className="mb-2.5 text-xs font-semibold text-violet-600">
          Just your next 3 topics — focus on one at a time.
        </p>
      )}
      <ul className="flex flex-col gap-2.5">
        {(upNextVariant === "test" ? items.slice(0, 3) : items).map((item) => (
          <li
            key={item.id}
            onClick={() => toggleItem(item.id)}
            className="flex cursor-pointer items-center gap-4 rounded-2xl border border-gray-100 bg-gray-50/60 px-4 py-3.5 hover:bg-violet-50/50 hover:border-violet-200 transition-all select-none"
          >
            {item.completed ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" fill="currentColor" />
            ) : (
              <Circle className="h-5 w-5 shrink-0 text-gray-300" strokeWidth={2} />
            )}

            <div className="min-w-0 flex-1">
              <p
                className={`truncate text-sm font-semibold ${
                  item.completed ? "text-gray-400 line-through" : "text-gray-900"
                }`}
              >
                {item.title}
              </p>
              <p
                className={`text-xs ${
                  item.completed ? "text-emerald-500 font-semibold" : "text-violet-600"
                }`}
              >
                {item.completed ? "Completed!" : `+${item.xp} XP on completion`}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
