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
:root {
  --primary-color: #1EAEDB;
  --primary-dark-color: #0FA0CE;
  --secondary-color: #222;
  --bg-color: #fff;
  --text-color: #222;
  --light-text: #888;
  --border-color: #eaeaea;
  --card-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
  --transition: all 0.3s ease;
  --radius: 8px;
  --max-width: 1200px;
  --font-main: 'Inter', sans-serif;
  --font-display: 'Playfair Display', serif;
  --font-code: 'Fira Code', monospace;
}

.current-focus {
  padding: 100px 0;
  background-color: #f8f9fa;
}

.focus-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(450px, 1fr));
  gap: 40px;
  margin-top: 50px;
}

.focus-item {
  background-color: white;
  border-radius: var(--radius);
  padding: 35px;
  box-shadow: var(--card-shadow);
  transition: var(--transition);
}

.focus-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 15px 30px rgba(0, 0, 0, 0.15);
}

.focus-header {
  display: flex;
  flex-direction: column;
  gap: .6rem;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 15px;
}

.focus-header h3 {
  font-size: 1.5rem;
  color: var(--text-color);
  margin-bottom: 0;
}

.focus-status {
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 0.6rem;
  font-weight: 600;
  background-color: rgba(30, 174, 219, 0.1);
  color: var(--primary-color);
}

.focus-description {
  color: var(--light-text);
  margin-bottom: 25px;
  line-height: 1.6;
}

.progress-container {
  margin-bottom: 25px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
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
  font-size: 1.1rem;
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
</style>