<script setup>
import projectImg from "@/assets/images/projects_default.jpg";
</script>

<template>
  <section id="projects" class="projects">
    <div class="container">
      <h2 class="section-title">Featured Projects</h2>

      <div class="projects-grid">
        <!-- Project 1 -->
        <div class="project-card">
          <div class="project-image">
            <img :src="projectImg" alt="E-commerce Website" />
          </div>
          <div class="project-content">
            <div class="project-tags">
              <span class="tag">HTML</span>
              <span class="tag">CSS</span>
              <span class="tag">JavaScript</span>
              <span class="tag">jQuery</span>
              <span class="tag">PHP</span>
            </div>
            <h3 class="project-title">Log Management System</h3>
            <div class="project-description">
              Developed a comprehensive log management system that enables the
              organization, creation, review, tagging, and deletion of logs.
              This system improves the efficiency of monitoring and debugging by
              providing a structured approach to handling log entries, making it
              easier for users to manage and analyze application logs
            </div>
            <!-- <div class="project-links">
                  <a href="#" class="project-link">View Project</a>
                  <a href="#" class="project-link">Source Code</a>
                </div> -->
          </div>
        </div>

        <!-- Project 2 -->
        <div class="project-card">
          <div class="project-image">
            <img
              :src="projectImg"
              alt="Maintenance of Insurance Bussiness System"
            />
          </div>
          <div class="project-content">
            <div class="project-tags">
              <span class="tag">HTML</span>
              <span class="tag">CSS</span>
              <span class="tag">JavaScript</span>
              <span class="tag">PHP</span>
              <span class="tag">MySQL</span>
              <span class="tag">Bootstrap</span>
              <span class="tag">Froala</span>
            </div>
            <h3 class="project-title">
              Maintenance of Insurance Bussiness System
            </h3>
            <h4>Main tasks:</h4>
            <div class="project-description">
              <ul>
                <li>Implementation of a new document generation library</li>
                <li>Implementation of an improved security system</li>
                <li>
                  Generating new reports for business and statistical analysis
                </li>
                <li>
                  Improvements to the calculation and visualization of the
                  offers module
                </li>
                <li>
                  Developing and maintaining a centralized system for creating
                  and distributing internal business documentation
                </li>
                <li>
                  Developing and maintaining a comprehensive insurance
                  calculator
                </li>
                <li>
                  Maintaining and updating a module for internal business orders
                  and the management of materials and resources
                </li>
                <li>Various small tasks, automations, and bug fixes</li>
              </ul>

              <strong>Technologies:</strong> PHP and various extensions and
              libraries, JavaScript, MySQL, Bootstrap, Froala, etc.
            </div>
            <!-- <div class="project-links">
                  <a href="#" class="project-link">View Project</a>
                  <a href="#" class="project-link">Source Code</a>
                </div> -->
          </div>
        </div>

        <!-- Project 3 -->
        <div class="project-card">
          <div class="project-image">
            <img :src="projectImg" alt="Portfolio Template" />
          </div>
          <div class="project-content">
            <div class="project-tags">
              <span class="tag">HTML</span>
              <span class="tag">CSS</span>
              <span class="tag">JavaScript</span>
              <span class="tag">jQuery</span>
              <span class="tag">PHP</span>
            </div>
            <h3 class="project-title">User Switching Module</h3>
            <div class="project-description">
              Developed a user switching module that allows administrators to
              assume the identity of other users within the project temporarily.
              This functionality is designed to facilitate the verification and
              testing of various features and permissions by enabling admins to
              experience the system from the perspective of different user
              roles.
            </div>
            <!-- <div class="project-links">
                  <a href="#" class="project-link">View Project</a>
                  <a href="#" class="project-link">Source Code</a>
                </div> -->
          </div>
        </div>
      </div>

      <div class="center-button">
        <button class="outline-button">View All Projects</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Projects Section */
.projects {
  background-color: var(--bg-color);
}

.projects-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2.5rem;
  margin-bottom: 3rem;
}

.project-card {
  background-color: var(--card-bg);
  border-radius: var(--border-radius);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  transition: var(--transition);
}

.project-card:hover {
  transform: translateY(-8px);
  box-shadow: var(--shadow-lg);
}

.project-image {
  height: 200px;
  overflow: hidden;
}

.project-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.project-card:hover .project-image img {
  transform: scale(1.05);
}

.project-content {
  padding: 1.5rem;
}

.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.tag {
  background-color: rgba(14, 165, 233, 0.1);
  color: var(--primary-color);
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
}

.project-title {
  margin-bottom: 0.75rem;
  font-size: 1.25rem;
}

.project-description {
  color: var(--text-light);
  margin-bottom: 1.5rem;
  font-size: 0.95rem;
}

.project-links {
  display: flex;
  gap: 1rem;
}

.project-link {
  color: var(--primary-color);
  font-weight: 500;
  font-size: 0.95rem;
  position: relative;
  transition: var(--transition);
}

.project-link::after {
  content: "";
  position: absolute;
  width: 0;
  height: 1px;
  bottom: -2px;
  left: 0;
  background-color: var(--primary-color);
  transition: var(--transition);
}

.project-link:hover::after {
  width: 100%;
}

.center-button {
  text-align: center;
}

@media (min-width: 768px) {
  .projects-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .projects-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
