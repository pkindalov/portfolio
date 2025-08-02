<script setup></script>
<template>
  <!-- Skills Section -->
  <section id="skills" class="skills">
    <div class="container">
      <h2 class="section-title">Skills & Expertise</h2>

      <div class="skills-grid">
        <div class="skill-category">
          <h3 class="category-title">Web Development</h3>

          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">HTML5 & CSS3</span>
              <span class="skill-percent">95%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 95%"></div>
            </div>
          </div>

          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">JavaScript</span>
              <span class="skill-percent">90%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 90%"></div>
            </div>
          </div>

          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">Responsive Design</span>
              <span class="skill-percent">90%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 92%"></div>
            </div>
          </div>
          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">PHP</span>
              <span class="skill-percent">80%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 80%"></div>
            </div>
          </div>
          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">MySQL</span>
              <span class="skill-percent">80%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 80%"></div>
            </div>
          </div>

          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">Ruby</span>
              <span class="skill-percent">60%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 60%"></div>
            </div>
          </div>

          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">Ruby On Rails</span>
              <span class="skill-percent">60%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 60%"></div>
            </div>
          </div>

          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">Typescript</span>
              <span class="skill-percent">60%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 60%"></div>
            </div>
          </div>
        </div>

        <div class="skill-category">
          <h3 class="category-title">Tools & Technologies</h3>

          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">Git & GitHub</span>
              <span class="skill-percent">85%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 85%"></div>
            </div>
          </div>

          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">Bootstrap</span>
              <span class="skill-percent">90%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 90%"></div>
            </div>
          </div>

          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">VS Code</span>
              <span class="skill-percent">95%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 95%"></div>
            </div>
          </div>

          <div class="skill-item">
            <div class="skill-info">
              <span class="skill-name">jQuery</span>
              <span class="skill-percent">90%</span>
            </div>
            <div class="skill-bar">
              <div class="skill-progress" style="width: 90%"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
/* Skills Section */
.skills {
  background-color: var(--card-bg);
}

.skills-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 3rem;
}

.category-title {
  margin-bottom: 1.5rem;
  font-size: 1.25rem;
}

.skill-item {
  margin-bottom: 1.5rem;
}

.skill-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}

.skill-name {
  font-weight: 500;
}

.skill-percent {
  color: var(--primary-color);
  font-weight: 600;
}

.skill-bar {
  height: 8px;
  background-color: var(--border-color);
  border-radius: 4px;
}

.skill-progress {
  height: 100%;
  background-color: var(--primary-color);
  border-radius: 4px;
  width: 0;
  transition: width 1s ease;
}

@media (min-width: 768px) {
  .skills-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
