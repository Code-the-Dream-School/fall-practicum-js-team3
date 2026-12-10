/* Soft pencil outlines used as decoration on the Projects floor. */
export default function ProjectsFloorSketches() {
  return (
    <div className='projects-floor-sketches' aria-hidden='true'>
      <svg className='projects-floor-sketch projects-floor-sketch-sphere' viewBox='0 0 100 100'>
        <circle cx='50' cy='50' r='43' />
        <path d='M8 50c12 16 72 16 84 0' strokeDasharray='2 6' />
      </svg>
      <svg className='projects-floor-sketch projects-floor-sketch-cube' viewBox='0 0 100 100'>
        <path d='m50 5 42 23v45L50 96 8 73V28Z' />
        <path d='M50 50v46M50 50 8 28m42 22 42-22' strokeDasharray='2 6' />
      </svg>
      <svg className='projects-floor-sketch projects-floor-sketch-pyramid' viewBox='0 0 100 100'>
        <path d='m50 7 42 75-42 12L8 82Z' />
        <path d='M50 7v87M50 7 8 82m42-75 42 75' strokeDasharray='2 6' />
      </svg>
      <svg className='projects-floor-sketch projects-floor-sketch-cone' viewBox='0 0 100 100'>
        <path d='m50 7 39 72a40 12 0 0 1-78 0Z' />
        <path d='M11 79a40 12 0 0 0 78 0' strokeDasharray='2 6' />
      </svg>
      <svg className='projects-floor-sketch projects-floor-sketch-cylinder' viewBox='0 0 100 100'>
        <path d='M10 24a40 13 0 0 1 80 0v52a40 13 0 0 1-80 0Z' />
        <path d='M10 24a40 13 0 0 0 80 0' strokeDasharray='2 6' />
      </svg>
      <svg className='projects-floor-sketch projects-floor-sketch-torus' viewBox='0 0 100 100'>
        <ellipse cx='50' cy='50' rx='43' ry='28' />
        <ellipse cx='50' cy='50' rx='16' ry='9' strokeDasharray='2 6' />
      </svg>
      <svg className='projects-floor-sketch projects-floor-sketch-sphere-extra' viewBox='0 0 100 100'>
        <circle cx='50' cy='50' r='43' />
        <path d='M8 50c12 16 72 16 84 0' strokeDasharray='2 6' />
      </svg>
      <svg className='projects-floor-sketch projects-floor-sketch-cone-extra' viewBox='0 0 100 100'>
        <path d='m50 7 39 72a40 12 0 0 1-78 0Z' />
        <path d='M11 79a40 12 0 0 0 78 0' strokeDasharray='2 6' />
      </svg>
      <svg className='projects-floor-sketch projects-floor-sketch-torus-extra' viewBox='0 0 100 100'>
        <ellipse cx='50' cy='50' rx='43' ry='28' />
        <ellipse cx='50' cy='50' rx='16' ry='9' strokeDasharray='2 6' />
      </svg>
    </div>
  )
}

export function ProjectsHeadingSketches() {
  return (
    <div className='projects-heading-sketches' aria-hidden='true'>
      <svg viewBox='0 0 100 100'>
        <path d='m50 5 42 30-42 30L8 35Z' />
        <path d='m8 35 42 60 42-60M50 5v60m0 30V65' />
        <path d='m50 65 42-30M50 65 8 35' strokeDasharray='2 6' />
      </svg>
    </div>
  )
}

export function ProjectsMobileSketchStrip() {
  return (
    <div className='projects-mobile-sketch-strip' aria-hidden='true'>
      <svg viewBox='0 0 100 100'>
        <circle cx='50' cy='50' r='43' />
        <path d='M8 50c12 16 72 16 84 0' strokeDasharray='2 6' />
      </svg>
      <svg viewBox='0 0 100 100'>
        <path d='m50 5 42 23v45L50 96 8 73V28Z' />
        <path d='M50 50v46M50 50 8 28m42 22 42-22' strokeDasharray='2 6' />
      </svg>
      <svg viewBox='0 0 100 100'>
        <ellipse cx='50' cy='50' rx='43' ry='28' />
        <ellipse cx='50' cy='50' rx='16' ry='9' strokeDasharray='2 6' />
      </svg>
    </div>
  )
}
