<script setup>
import { useRoute } from "vue-router";
import AdminCurrentFocusForm from "@/features/admin/components/current-focus/AdminCurrentFocusForm.vue";

const route = useRoute();
</script>

<template>
  <AdminCurrentFocusForm :focusId="route.params.id" />
</template>
