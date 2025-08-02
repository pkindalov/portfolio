<script setup>
import projectImg from "@/assets/images/projects_default.jpg";
import ProjectCard from "./ProjectCard.vue";
</script>

<template>
  <section id="projects" class="projects">
    <div class="container">
      <h2 class="section-title">Featured Projects</h2>

      <div class="projects-grid">
        <!-- Project 1 -->
        <ProjectCard
          :img="projectImg"
          alt="E-commerce Website"
          title="Log Management System"
          :tags="['HTML', 'CSS', 'JavaScript', 'jQuery', 'PHP']"
          description="Developed a comprehensive log management system that enables the organization, creation, review, tagging, and deletion of logs. This system improves the efficiency of monitoring and debugging by providing a structured approach to handling log entries, making it easier for users to manage and analyze application logs"
        />

        <!-- Project 2 -->
        <ProjectCard
          :img="projectImg"
          alt="Insurance Business System"
          title="Maintenance of Insurance Business System"
          :tags="[
            'HTML',
            'CSS',
            'JavaScript',
            'PHP',
            'MySQL',
            'Bootstrap',
            'Froala',
          ]"
          description="Implementation of a new document generation library. Implementation of an improved security system. Generating new reports for business and statistical analysis. Improvements to the calculation and visualization of the offers module. Developing and maintaining a centralized system for creating and distributing internal business documentation. Developing and maintaining a comprehensive insurance calculator. Maintaining and updating a module for internal business orders and the management of materials and resources. Various small tasks, automations, and bug fixes."
        />

        <!-- Project 3 -->
        <ProjectCard
          :img="projectImg"
          alt="Portfolio Template"
          title="User Switching Module"
          :tags="['HTML', 'CSS', 'JavaScript', 'jQuery', 'PHP']"
          description="Developed a user switching module that allows administrators to assume the identity of other users within the project temporarily. This functionality is designed to facilitate the verification and testing of various features and permissions by enabling admins to experience the system from the perspective of different user roles."
        />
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
