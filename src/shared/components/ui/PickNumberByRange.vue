<script setup>
import {computed, ref} from "vue";

const props = defineProps({
  start: {
    type: Number,
    required: false,
    default: 0,
  },
  end: {
    type: Number,
    required: false,
    default: 50,
  },
  defaultSelected: {
    type: Number,
    required: false,
    default: new Date().getFullYear(),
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
  disabled: {
    type: Boolean,
    required: false,
    default: false,
  }
});

const numbersRange = computed(() => {
  const numbers = [];
  for (let i = Math.min(props.start, props.end); i <= Math.max(props.start, props.end); i++) numbers.push(i);
  return numbers;
});

const pickedNumber = ref(props.defaultSelected);

const emit = defineEmits(["emitPickNumber"]);

const sendPickedNumber = function () {
  emit('emitPickNumber', pickedNumber.value);
}


</script>

<template>
  <span class="label-text">Year</span>
  <select :disabled="disabled" v-model="pickedNumber" :id="id" :name="name" @change="sendPickedNumber">
    <option v-for="num in numbersRange" :key="num" :value="num">{{ num }}</option>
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