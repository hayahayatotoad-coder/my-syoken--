
import { Student } from './types';

export const SUBJECTS = [
  '国語', '社会', '算数', '理科', '生活', '音楽', '図画工作', '体育', '道徳', '外国語', '総合'
];

export const INITIAL_STUDENTS: Student[] = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  name: `${i + 1}番 児童`
}));

export const STORAGE_KEY = 'teacher_shoken_logs_v1';
