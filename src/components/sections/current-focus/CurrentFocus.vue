<script setup>

</script>

<template>
  <section id="current-focus" class="current-focus">
    <div class="container">
      <h2 class="section-title">What I'm Working On</h2>

      <div class="focus-grid">
        <div class="focus-item">
          <div class="focus-header">
            <h3>Currently improving my portfolio to reflect recent work and professional growth</h3>
            <span class="focus-status">In Progress</span>
          </div>
          <p class="focus-description">
            Engaged in updating and optimizing my portfolio to present my professional work more effectively.
          </p>
          <div class="progress-container">
            <div class="progress-info">
              <span>Overall Progress</span>
              <span class="progress-percent">75%</span>
            </div>
            <div class="progress-bar-wrapper">
              <div class="progress-bar-fill" style="width: 75%"></div>
            </div>
          </div>
          <div class="focus-milestones">
            <div class="milestone completed">✓ Frontend Design</div>
            <div class="milestone completed">✓ Create/Editing Projects</div>
            <div class="milestone active">→ Working on improving the current page.</div>
            <div class="milestone active">Working on learning goals page.</div>
          </div>
        </div>


        <div class="focus-item">
          <div class="focus-header">
            <h3>Developing and exploring various project ideas to expand my technical skills and creativity.</h3>
            <span class="focus-status">In Progress</span>
          </div>
          <p class="focus-description">
            Working on diverse project ideas while exploring new technologies to expand my development skills.
          </p>
          <div class="progress-container">
            <div class="progress-info">
              <span>Overall Progress</span>
              <span class="progress-percent">30%</span>
            </div>
            <div class="progress-bar-wrapper">
              <div class="progress-bar-fill" style="width: 40%"></div>
            </div>
          </div>
          <div class="focus-milestones">
            <div class="milestone active">→ Practicing new technologies.</div>
            <div class="milestone active">→ Exploring new ideas.</div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* make sizing predictable */
*,
*::before,
*::after {
  box-sizing: border-box;
}


.current-focus {
  padding: clamp(40px, 6vw, 100px) 0;
  background-color: #f8f9fa;
}

.focus-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: clamp(16px, 3vw, 40px);
  margin-top: clamp(24px, 4vw, 50px);
}

/* card */
.focus-item {
  background-color: white;
  border-radius: var(--radius);
  padding: clamp(16px, 2.5vw, 35px);
  box-shadow: var(--card-shadow);
  transition: var(--transition);
  overflow: hidden;
}

/* hover lift effect (only apply on pointer devices) */
@media (hover: hover) and (pointer: fine) {
  .focus-item:hover {
    transform: translateY(-5px);
    box-shadow: 0 15px 30px rgba(0, 0, 0, 0.15);
  }
}

/* header layout:
   - inline (title left, status right) on md+ screens */
.focus-header {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  align-items: flex-start;
  margin-bottom: 15px;
}

/* at medium+ screens, place title and status on one line */
@media (min-width: 768px) {
  .focus-header {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
}

.focus-header h3 {
  font-size: clamp(1.05rem, 1.8vw, 1.5rem);
  color: var(--text-color);
  margin: 0;
  line-height: 1.25;
  word-break: break-word;
  hyphens: auto;
  flex: 1 1 auto;
}

.focus-status {
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 0.72rem;
  font-weight: 600;
  background-color: rgba(30, 174, 219, 0.1);
  color: var(--primary-color);
  white-space: nowrap;
  align-self: flex-start;
}

@media (min-width: 768px) {
  .focus-status {
    align-self: center;
    margin-left: 12px;
  }
}

.focus-description {
  color: var(--light-text);
  margin: 14px 0 20px;
  line-height: 1.6;
  font-size: clamp(.9rem, 1.6vw, 1rem);
}

.progress-container {
  margin-bottom: 18px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  font-size: 0.9rem;
}

.progress-info span:first-child {
  color: var(--text-color);
  font-weight: 500;
}

.progress-percent {
  color: var(--primary-color);
  font-weight: 700;
  font-size: clamp(.95rem, 1.6vw, 1.1rem);
  margin-left: 12px;
  white-space: nowrap;
}

.progress-bar-wrapper {
  height: 12px;
  background-color: #f1f1f1;
  border-radius: 6px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--primary-color), var(--primary-color));
  border-radius: 6px;
  transition: width 1s ease-in-out;
  min-width: 6%;
}

.focus-milestones {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.milestone {
  padding: 8px 15px;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 500;
  background-color: #f8f9fa;
  color: var(--light-text);
  transition: var(--transition);
  flex: 1 1 180px;
  min-width: 140px;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: normal;
}

.milestone.completed {
  background-color: rgba(46, 204, 113, 0.1);
  color: #2ecc71;
}

.milestone.active {
  background-color: rgba(30, 174, 219, 0.1);
  color: var(--primary-color);
  font-weight: 600;
}


@media (max-width: 420px) {
  .section-title {
    font-size: 2rem;
    margin: 2.5rem 0;
  }

  .focus-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .milestone {
    white-space: normal;
    flex: 1 1 100%;
    min-width: 0;
  }

  .focus-status {
    align-self: flex-start;
  }
}
</style>