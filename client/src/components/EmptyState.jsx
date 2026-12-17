import { SearchX } from "lucide-react";
import { Link } from "react-router-dom";

export default function EmptyState({ title = "No rooms found", description = "Try adjusting your filters to see more places.", action, actionLabel = "Explore rooms" }) {
  return (
    <div className="empty-state"><span className="empty-state-icon"><SearchX size={26} /></span><h3>{title}</h3><p>{description}</p>
      {action ? <button className="button button-secondary" onClick={action} type="button">{actionLabel}</button> : <Link className="button button-secondary" to="/search">{actionLabel}</Link>}
    </div>
  );
}
