/*
  MyProjectsPage: lets a signed-in user find, open, create, and remove projects.
  The shared landing-page floor and wood grain keep the page in BlockCAD's visual style.
*/
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../hooks/useAuthStore.ts'
import { ApiError } from '../services/apiClient.ts'
import { deleteProject, fetchProjects } from '../services/projectApi.ts'
import type { Project } from '../types/project.ts'
import DeleteProjectDialog from '../components/DeleteProjectDialog.tsx'
import DeleteSuccessDialog from '../components/DeleteSuccessDialog.tsx'
import ProjectsFloorSketches, {
  ProjectsHeadingSketches,
  ProjectsMobileSketchStrip,
} from '../components/ProjectsFloorSketches.tsx'
import './LandingPage.css'
import './MyProjectsPage.css'

const previewScenes = [
  <>
    <path d='M28 78h204' stroke='#b8cbcc' strokeWidth='3' />
    <path d='m70 65 23-38 23 38Z' fill='#067a8e' />
    <circle cx='151' cy='48' r='18' fill='#e71d36' />
    <path d='m184 60 18-32 18 32Z' fill='#ffc93c' />
  </>,
  <>
    <path d='M28 78h204' stroke='#b8cbcc' strokeWidth='3' />
    <path d='m57 58 24-14 24 14v20L81 92 57 78Z' fill='#e71d36' />
    <path d='m122 65 21-37 21 37Z' fill='#067a8e' />
    <rect x='181' y='38' width='36' height='36' rx='8' fill='#ffc93c' />
  </>,
  <>
    <path d='M28 78h204' stroke='#b8cbcc' strokeWidth='3' />
    <rect x='54' y='43' width='40' height='35' rx='7' fill='#067a8e' />
    <circle cx='137' cy='54' r='22' fill='#ffc93c' />
    <path d='m179 67 20-38 20 38Z' fill='#e71d36' />
  </>,
]

function ProjectPreview({ index }: { index: number }) {
  return (
    <svg
      className='projects-card-preview'
      viewBox='0 0 260 104'
      role='img'
      aria-label='Decorative shape preview'
      aria-hidden='true'
      focusable='false'
    >
      <rect x='1' y='1' width='258' height='102' rx='13' fill='#eef5f5' />
      {previewScenes[index % previewScenes.length]}
    </svg>
  )
}

function ProjectCard({
  project,
  index,
  onDelete,
}: {
  project: Project
  index: number
  onDelete: (project: Project, button: HTMLButtonElement) => void
}) {
  const updated = new Date(project.updatedAt)
  const updatedLabel = Number.isNaN(updated.getTime())
    ? 'Date unavailable'
    : updated.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

  return (
    <li className='projects-card'>
      <ProjectPreview index={index} />
      <div className='projects-card-copy'>
        <h2 className='projects-card-title'>{project.name}</h2>
        <p className='projects-card-updated'>
          Updated <time dateTime={project.updatedAt}>{updatedLabel}</time>
        </p>
      </div>
      <div className='projects-card-actions'>
        <Link
          className='projects-open-button'
          to={`/editor/${project.id}`}
          aria-label={`Open project ${project.name}`}
        >
          Open project
        </Link>
        <button
          className='projects-delete-button'
          type='button'
          aria-label={`Delete ${project.name}`}
          onClick={(event) => onDelete(project, event.currentTarget)}
        >
          Delete
        </button>
      </div>
    </li>
  )
}

function ProjectSkeleton({ index }: { index: number }) {
  return (
    <li className='projects-card projects-card-skeleton' aria-hidden='true' key={index}>
      <span className='projects-skeleton-preview' />
      <span className='projects-skeleton-title' />
      <span className='projects-skeleton-date' />
      <span className='projects-skeleton-actions' />
    </li>
  )
}

export default function MyProjectsPage() {
  const navigate = useNavigate()
  const token = useAuthStore((state) => state.token)
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [isSessionExpired, setIsSessionExpired] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [searchText, setSearchText] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false)
  const deleteButtonRef = useRef<HTMLButtonElement | null>(null)
  const headingRef = useRef<HTMLHeadingElement | null>(null)

  useEffect(() => {
    const timerId = window.setTimeout(() => setDebouncedSearch(searchText), 300)
    return () => window.clearTimeout(timerId)
  }, [searchText])

  useEffect(() => {
    if (!token) return
    const authToken = token

    const controller = new AbortController()

    async function loadProjects() {
      setIsLoading(true)
      setErrorMessage('')
      setIsSessionExpired(false)
      try {
        const response = await fetchProjects(authToken, debouncedSearch, controller.signal)
        setProjects(response.projects)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (error instanceof ApiError && error.status === 401) {
          setIsSessionExpired(true)
          setProjects([])
        } else {
          setErrorMessage('Please check your connection or try again shortly.')
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    void loadProjects()
    return () => controller.abort()
  }, [token, retryCount, debouncedSearch])

  async function handleDeleteProject() {
    if (!projectToDelete || !token || isDeleting) return

    setIsDeleting(true)
    setDeleteError('')
    try {
      await deleteProject(token, projectToDelete.id)
      setProjects((current) => current.filter((project) => project.id !== projectToDelete.id))
      setProjectToDelete(null)
      setShowDeleteSuccess(true)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setIsSessionExpired(true)
        setProjects([])
        setProjectToDelete(null)
      } else {
        setDeleteError('Could not delete the project. Please try again.')
      }
    } finally {
      setIsDeleting(false)
    }
  }

  function openDeleteDialog(project: Project, button: HTMLButtonElement) {
    deleteButtonRef.current = button
    setDeleteError('')
    setProjectToDelete(project)
  }

  function cancelDelete() {
    if (isDeleting) return
    setProjectToDelete(null)
    setDeleteError('')
    requestAnimationFrame(() => {
      if (deleteButtonRef.current?.isConnected) deleteButtonRef.current.focus()
    })
  }

  const hasSearch = debouncedSearch.trim().length > 0
  const isEmpty = !isLoading && !isSessionExpired && !errorMessage && projects.length === 0

  return (
    <div className='landing-page projects-page'>
      <main className='projects-main'>
        <ProjectsFloorSketches />
        <section className='projects-content' aria-labelledby='projects-title'>
          <div className='projects-heading'>
            <div>
              <p className='projects-eyebrow'>YOUR WORKSPACE</p>
              <h1 id='projects-title' ref={headingRef} tabIndex={-1}>
                My Projects
              </h1>
              <p className='projects-intro'>Pick up where you left off.</p>
            </div>
            <ProjectsHeadingSketches />
            <button
              type='button'
              className='projects-create-button'
              onClick={() => navigate('/editor')}
            >
              <span aria-hidden='true'>+</span> Create new project
            </button>
          </div>

          <div className='projects-toolbar'>
            <label htmlFor='projects-search'>Search projects</label>
            <div className='projects-search-wrap'>
              <svg viewBox='0 0 24 24' aria-hidden='true' className='projects-search-icon'>
                <circle cx='10.8' cy='10.8' r='6.8' />
                <path d='m16 16 4.3 4.3' />
              </svg>
              <input
                id='projects-search'
                type='search'
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder='Search by project name'
                aria-controls='projects-list'
              />
              {searchText && (
                <button
                  type='button'
                  className='projects-clear-search'
                  onClick={() => setSearchText('')}
                >
                  Clear
                </button>
              )}
            </div>
            {!isLoading && !isSessionExpired && !errorMessage && projects.length > 0 && (
              <p className='projects-count' aria-live='polite'>
                {projects.length} {projects.length === 1 ? 'project' : 'projects'}
              </p>
            )}
          </div>

          <ProjectsMobileSketchStrip />

          {isLoading && (
            <>
              <p className='projects-loading-label' role='status' aria-live='polite'>
                Loading your projects...
              </p>
              <ul className='projects-grid projects-grid-loading' id='projects-list' aria-busy='true'>
                {[0, 1, 2].map((index) => <ProjectSkeleton index={index} key={index} />)}
              </ul>
            </>
          )}

          {!isLoading && isSessionExpired && (
            <div className='projects-state projects-state-message' role='alert'>
              <span className='projects-state-icon' aria-hidden='true'>!</span>
              <h2>Your session has expired</h2>
              <p>Sign in again to get back to your projects.</p>
              <Link className='projects-open-button' to='/login'>Sign in again</Link>
            </div>
          )}

          {!isLoading && !isSessionExpired && errorMessage && (
            <div className='projects-state projects-state-message' role='alert'>
              <span className='projects-state-icon' aria-hidden='true'>!</span>
              <h2>Could not load your projects</h2>
              <p>{errorMessage}</p>
              <button
                type='button'
                className='projects-open-button'
                onClick={() => setRetryCount((count) => count + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {isEmpty && !hasSearch && (
            <div className='projects-state projects-empty-state'>
              <span className='projects-empty-art' aria-hidden='true'>
                <span />
                <span />
                <span />
              </span>
              <h2>Make room for your next big idea</h2>
              <p>Your saved designs will show up here when you create them.</p>
              <button
                type='button'
                className='projects-create-button'
                onClick={() => navigate('/editor')}
              >
                <span aria-hidden='true'>+</span> Create your first project
              </button>
            </div>
          )}

          {isEmpty && hasSearch && (
            <div className='projects-state projects-state-message'>
              <span className='projects-state-icon projects-search-state-icon' aria-hidden='true'>⌕</span>
              <h2>No projects found</h2>
              <p>There are no projects matching “{debouncedSearch.trim()}”.</p>
              <button type='button' className='projects-text-button' onClick={() => setSearchText('')}>
                Clear search
              </button>
            </div>
          )}

          {!isLoading && !isSessionExpired && !errorMessage && projects.length > 0 && (
            <ul className='projects-grid' id='projects-list' aria-label='Saved projects'>
              {projects.map((project, index) => (
                <ProjectCard
                  project={project}
                  index={index}
                  key={project.id}
                  onDelete={openDeleteDialog}
                />
              ))}
            </ul>
          )}
        </section>
      </main>

      {projectToDelete && (
        <DeleteProjectDialog
          projectName={projectToDelete.name}
          onCancel={cancelDelete}
          onConfirm={handleDeleteProject}
          isDeleting={isDeleting}
          errorMessage={deleteError}
        />
      )}

      {showDeleteSuccess && (
        <DeleteSuccessDialog
          onClose={() => {
            setShowDeleteSuccess(false)
            requestAnimationFrame(() => headingRef.current?.focus())
          }}
        />
      )}
    </div>
  )
}
