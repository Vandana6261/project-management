import { useState } from "react";
import { Link, useNavigation } from "react-router-dom";
import { Calendar, ArrowRight, UserPlus, FolderKanban, PlusSquare, ChevronLeft, ChevronRight } from "lucide-react";
import AddMemberModal from "./AddMemberModal";
import AddTaskModal from "./AddTaskModal"; // Import the new modal
import useProjectContext from "../context/ProjectContext";

function ProjectList({ projects = [] }) {
  const {
    selectedProject,
    setSelectedProject,
    loading,
    page,
    totalPages,
    totalProjects,
    limit,
    goToPage,
    nextPage,
    prevPage,
  } = useProjectContext();
  const [selectedProjectForMember, setSelectedProjectForMember] = useState(null);
  const [selectedProjectForTask, setSelectedProjectForTask] = useState(null);
  const navigation = useNavigation();

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const displayTotal = totalProjects || projects.length;
  const startItem = totalProjects > 0 ? (page - 1) * limit + 1 : 0;
  const endItem = totalProjects > 0 ? Math.min(page * limit, totalProjects) : projects.length;

  const getPageNumbers = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const pages = [1];
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);

    if (start > 2) pages.push("ellipsis-start");
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    if (end < totalPages - 1) pages.push("ellipsis-end");
    pages.push(totalPages);

    return pages;
  };

  return (
    <>
      <div className="p-6 rounded-2xl bg-card border border-cardBorder shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-extrabold text-title">Active Projects</h3>
            <span className="text-xs font-bold text-muted">{displayTotal} Total</span>
          </div>

          <div className={`space-y-4 transition-opacity duration-200 ${loading ? "opacity-60 pointer-events-none" : ""}`}>
            {projects.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-cardBorder rounded-xl">
                <FolderKanban className="w-8 h-8 text-muted mx-auto mb-2 opacity-50" />
                <p className="text-sm font-semibold text-title">No Projects Found</p>
                <p className="text-xs text-muted mt-1">
                  You are not assigned to any projects yet. Create one to get started.
                </p>
              </div>
            ) : (
              projects.map((item) => {
                const { id: memberId, role, project } = item;       // use item.id and rename it as memberId
                const targetProject = project;
                const { id: projectId, name, description, status, priority, dueDate } = targetProject;

                // Check if user has permission to manage members / tasks
                const normalizedRole = (role || "").toLowerCase();
                const canAddMember = normalizedRole === "owner" || normalizedRole === "admin";
                const canAddTask = normalizedRole === "owner" || normalizedRole === "admin";
                const isOpening = navigation.state === "loading" && (selectedProject?.id === projectId || selectedProject === projectId);

                return (
                  <div
                    key={memberId || projectId}
                    className="p-4 rounded-xl bg-inputBg border border-inputBorder hover:border-cardBorder transition-all flex flex-col justify-between gap-3"
                  >
                    {/* Header: Title & Action Buttons */}
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        {role && (
                          <span className="text-[10px] font-mono uppercase font-bold text-secondary tracking-wider block mb-0.5">
                            Role: {role}
                          </span>
                        )}
                        <h4 className="text-sm font-bold text-title">{name}</h4>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Add Task Button */}
                        {canAddTask && (
                          <button
                            onClick={() => setSelectedProjectForTask(targetProject)}
                            className="flex items-center gap-1 text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-lg bg-secondary/10 hover:bg-secondary/20 text-secondary border border-secondary/20 transition-all cursor-pointer"
                            title="Add Task to Project"
                          >
                            <PlusSquare className="w-3 h-3" />
                            <span>Add Task</span>
                          </button>
                        )}

                        {/* Add Member Button */}
                        {canAddMember && (
                          <button
                            onClick={() => setSelectedProjectForMember(targetProject)}
                            className="flex items-center gap-1 text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 transition-all cursor-pointer"
                            title="Add Member to Project"
                          >
                            <UserPlus className="w-3 h-3" />
                            <span>Add Member</span>
                          </button>
                        )}

                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border border-cardBorder bg-card text-title shrink-0">
                          {status || "Active"}
                        </span>
                      </div>
                    </div>

                    {/* Description */}
                    {description && (
                      <p className="text-xs text-muted line-clamp-2">
                        {description}
                      </p>
                    )}

                    {/* Metadata & Open Link */}
                    <div className="flex justify-between items-center pt-2 border-t border-cardBorder/50 text-[11px] text-muted">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-muted" />
                          Due: {formatDate(dueDate)}
                        </span>
                        {priority && (
                          <span className="uppercase font-semibold text-[10px] px-1.5 py-0.2 rounded bg-card">
                            {priority}
                          </span>
                        )}
                      </div>

                      <Link
                        to={`/workspace/${projectId}`}
                        onClick={() => setSelectedProject(targetProject)}
                        className={`flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primaryHover transition-colors cursor-pointer ${isOpening ? "pointer-events-none opacity-60" : ""} `}
                      >
                        <span>{isOpening ? "Opening..." : "Open Project"}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {totalPages > 0 && (
            <div className="mt-6 pt-4 border-t border-cardBorder flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs font-medium text-muted">
                Showing <span className="font-bold text-title">{startItem}</span>–
                <span className="font-bold text-title">{endItem}</span> of{" "}
                <span className="font-bold text-title">{displayTotal}</span>{" "}
                <span className="text-muted/70">(Page {page} of {totalPages})</span>
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prevPage}
                  disabled={loading || page <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-inputBorder bg-inputBg text-title hover:border-primary/40 hover:text-primary transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-1">
                  {getPageNumbers().map((item) =>
                    typeof item === "string" ? (
                      <span key={item} className="px-1.5 text-xs text-muted select-none">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => goToPage(item)}
                        disabled={loading}
                        aria-current={item === page ? "page" : undefined}
                        className={`min-w-[30px] h-[30px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:pointer-events-none ${
                          item === page
                            ? "bg-primary text-white shadow-sm shadow-primary/20"
                            : "border border-inputBorder bg-inputBg text-muted hover:text-title hover:border-cardBorder"
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                </div>

                <button
                  type="button"
                  onClick={nextPage}
                  disabled={loading || page >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-inputBorder bg-inputBg text-title hover:border-primary/40 hover:text-primary transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Member Modal */}
      {selectedProjectForMember && (
        <AddMemberModal
          project={selectedProjectForMember}
          onClose={() => setSelectedProjectForMember(null)}
        />
      )}

      {/* Add Task Modal */}
      {selectedProjectForTask && (
        <AddTaskModal
          project={selectedProjectForTask}
          onClose={() => setSelectedProjectForTask(null)}
          onTaskAdded={() => console.log("Task successfully added")}
        />
      )}
    </>
  );
}

export default ProjectList;