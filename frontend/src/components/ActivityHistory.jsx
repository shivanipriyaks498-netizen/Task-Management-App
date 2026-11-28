
import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  PlusCircle,
  Edit,
  Trash2,
  RefreshCw,
  Activity,
} from "lucide-react";
import api from "../services/api";

function ActivityHistory() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchActivities = useCallback(async () => {
    try {
      setError("");
      const response = await api.get("/activities");
      setActivities(response.data.activities || []);
    } catch (err) {
      setError("Unable to load activity history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActivities();

    const interval = setInterval(fetchActivities, 10000);

    return () => clearInterval(interval);
  }, [fetchActivities]);

  const getActivityDetails = (action) => {
    switch (action) {
      case "Task Created":
        return {
          icon: <PlusCircle size={19} />,
          className: "created",
          label: "Created",
        };

      case "Task Updated":
        return {
          icon: <Edit size={19} />,
          className: "updated",
          label: "Updated",
        };

      case "Status Changed":
        return {
          icon: <RefreshCw size={19} />,
          className: "status-changed",
          label: "Status Changed",
        };

      case "Task Deleted":
        return {
          icon: <Trash2 size={19} />,
          className: "deleted",
          label: "Deleted",
        };

      default:
        return {
          icon: <Clock size={19} />,
          className: "default",
          label: action,
        };
    }
  };

  return (
    <section className="activity-history">
      <div className="activity-heading">
        <div className="activity-title">
          <div className="activity-title-icon">
            <Activity size={21} />
          </div>

          <div>
            <h2>Activity History</h2>
            <p>Keep track of your recent task activities</p>
          </div>
        </div>

        <span className="activity-count">
          {activities.length} {activities.length === 1 ? "Activity" : "Activities"}
        </span>
      </div>

      {loading && (
        <div className="activity-message">
          <Clock size={20} />
          <p>Loading activities...</p>
        </div>
      )}

      {error && (
        <div className="activity-message activity-error">
          {error}
        </div>
      )}

      {!loading && !error && activities.length === 0 && (
        <div className="activity-empty">
          <div className="activity-empty-icon">
            <Activity size={28} />
          </div>
          <h3>No activities yet</h3>
          <p>Your task activities will appear here.</p>
        </div>
      )}

      {!loading && !error && activities.length > 0 && (
        <div className="activity-list">
          {activities.map((activity) => {
            const details = getActivityDetails(activity.action);

            return (
              <div className="activity-item" key={activity._id}>
                <div className={`activity-icon ${details.className}`}>
                  {details.icon}
                </div>

                <div className="activity-content">
                  <div className="activity-item-top">
                    <strong>{details.label}</strong>
                    <span className="activity-time">
                      {new Date(activity.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <p>{activity.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default ActivityHistory;
