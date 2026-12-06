import { createContext, useState, useContext, useCallback, useRef } from "react";
import { cusApi } from "../services/customFetch";

const ProjectContext = createContext();

export const ProjectProvider = ({ children }) => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false); // Cache flag for UI
  const [selectedProject, setSelectedProject] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalProjects, setTotalProjects] = useState(0);

  const limit = 10;

  const [isWorkSpaceSidebarOpen, setIsWorkSpaceSidebarOpen] = useState(false);

  const fetchedPageRef = useRef(null);
  const requestIdRef = useRef(0);

  // Memoized fetch function so it can be safely used in useEffects
  const fetchProjects = useCallback(async (targetPage = 1, forceRefresh = false) => {
    const requestedPage = Math.max(1, Number(targetPage) || 1);

    // Avoid re-fetching if this exact page is already cached (unless explicitly forced)
    if (fetchedPageRef.current === requestedPage && !forceRefresh) return;

    const previousPage = fetchedPageRef.current;
    const requestId = ++requestIdRef.current;
    fetchedPageRef.current = requestedPage;
    setLoading(true);

    try {
      const response = await cusApi.get(`project/get-project?limit=${limit}&page=${requestedPage}`);
      const data = await response.json();

      if (requestId !== requestIdRef.current) return;

      if (!response.ok || !data?.success) {
        fetchedPageRef.current = previousPage;
        console.error("Failed to fetch projects:", data?.message || response.statusText);
        return;
      }

      const projectPayload = data.project || {};
      const pagination = projectPayload.pagination || {};

      setProjects(projectPayload.projects || []);
      setPage(pagination.currentPage ?? requestedPage);
      setTotalPages(pagination.totalPages ?? 0);
      setTotalProjects(pagination.totalProjects ?? 0);
      setHasFetched(true);
    } catch (error) {
      if (requestId === requestIdRef.current) {
        fetchedPageRef.current = previousPage;
      }
      console.error("Failed to fetch projects:", error);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [limit]);

  const goToPage = useCallback((nextPage) => {
    const boundedPage = totalPages > 0
      ? Math.min(Math.max(1, nextPage), totalPages)
      : Math.max(1, nextPage);

    if (boundedPage === page && fetchedPageRef.current === boundedPage) return;
    return fetchProjects(boundedPage);
  }, [fetchProjects, page, totalPages]);

  const nextPage = useCallback(() => {
    if (loading || (totalPages > 0 && page >= totalPages)) return;
    return goToPage(page + 1);
  }, [goToPage, loading, page, totalPages]);

  const prevPage = useCallback(() => {
    if (loading || page <= 1) return;
    return goToPage(page - 1);
  }, [goToPage, loading, page]);

  // Helper to invalidate and re-fetch projects after creating a new one
  const refreshProjects = useCallback((targetPage = 1) => {
    fetchedPageRef.current = null;
    return fetchProjects(targetPage, true);
  }, [fetchProjects]);

  // Fetch single project details by ID (can be used on-demand to refresh project state)
  const fetchProjectById = useCallback(async (id) => {
    if (!id) return;
    try {
      const response = await cusApi.get(`project/${id}`);
      const result = await response.json();
      if (result.success) {
        setSelectedProject(result.data);
        return result.data;
      }
    } catch (error) {
      console.error("Failed to fetch project details:", error);
    }
  }, []);

  return (
    <ProjectContext.Provider
      value={{
        projects,
        loading,
        hasFetched,
        page,
        totalPages,
        totalProjects,
        limit,
        fetchProjects,
        refreshProjects,
        goToPage,
        nextPage,
        prevPage,
        selectedProject,
        setSelectedProject,
        fetchProjectById,
        isWorkSpaceSidebarOpen,
        setIsWorkSpaceSidebarOpen,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export default function useProjectContext() {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error("useProjectContext must be used within a ProjectProvider");
  }
  return context;
}