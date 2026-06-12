<script setup>
import AdminCvEntryForm from "@/features/admin/components/cv/AdminCvEntryForm.vue";

const props = defineProps({
  id: {
    type: String,
    required: true,
  },
});
</script>

<template>
  <AdminCvEntryForm :entry-id="props.id" />
</template>
