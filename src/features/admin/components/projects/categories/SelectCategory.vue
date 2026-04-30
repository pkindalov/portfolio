<script setup>
import {useCategoriesStore} from "@/features/projects/stores/categories.js";
import {onMounted, ref} from "vue";

const store = useCategoriesStore();
const props = defineProps({
  disabled: {
    type: Boolean,
    required: false,
    default: false
  },
  defaultSelected: {
    type: Number,
    required: false,
    default: 0
  },
  name: {
    type: String,
    required: false,
    default: ''
  },
  id: {
    type: String,
    required: false,
    default: ''
  },
});

const pickedCategory = ref(props.defaultSelected);
const emit = defineEmits(["emitSelectedCategory"]);

const sendPickedCategory = function () {
  emit('emitSelectedCategory', pickedCategory.value);
}


onMounted(() => {
  try {
    store.getAllCategories();
  } catch (e) {
    console.error(e.message);
    store.categories = [];
  }
});


</script>

<template>
  <span class="label-text">Category</span>
  <select :disabled="store.categories.length === 0" v-model="pickedCategory" :id="props.id" :name="props.name"
          @change="sendPickedCategory">
    <option v-if="store.categories.length === 0" value="0">No Categories found.</option>
    <option v-if="props.defaultSelected === 0" value="0">Select Category</option>
    <option v-for="cat in store.categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
  </select>
</template>

<style scoped>
select {
  padding: 0.75rem 1rem;
  border: 1px solid var(--border-color);
  border-radius: calc(var(--border-radius) / 1.6);
  transition: var(--transition);
  font-size: 0.95rem;
  background: transparent;
}

select:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 6px rgba(14, 165, 233, 0.04);
}
</style>