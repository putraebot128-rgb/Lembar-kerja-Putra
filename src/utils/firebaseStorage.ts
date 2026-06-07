/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  writeBatch,
  updateDoc,
} from "firebase/firestore";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { db, auth, handleFirestoreError, OperationType } from "./firebase";
import { DEFAULT_ENTITIES } from "./storage";
import { Entity, Task } from "../types";

// Auth integrations
export const signInWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error: any) {
    console.error("Firebase auth popup error:", error);
    throw error;
  }
};

export const logOutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Sign out error:", error);
  }
};

// Seed default accounts to Firestore if none exist
export const seedDefaultEntitiesForUser = async (userId: string): Promise<Entity[]> => {
  const timestamp = Date.now();
  const batch = writeBatch(db);
  const seeded: Entity[] = [];

  DEFAULT_ENTITIES.forEach((ent, idx) => {
    const entId = `ent-seeded-${idx + 1}-${timestamp}-${Math.random().toString(36).substr(2, 5)}`;
    const newEnt = {
      ...ent,
      id: entId,
      userId,
      createdAt: timestamp,
    };

    const docRef = doc(db, "entities", entId);
    batch.set(docRef, newEnt);
    seeded.push(newEnt as unknown as Entity);
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "entities");
  }

  return seeded;
};

// Fetch Entities
export const fetchUserEntities = async (userId: string): Promise<Entity[]> => {
  const path = "entities";
  try {
    const q = query(collection(db, path), where("userId", "==", userId));
    const querySnapshot = await getDocs(q);
    const results: Entity[] = [];
    querySnapshot.forEach((doc) => {
      results.push(doc.data() as Entity);
    });
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
};

// Add Entity
export const addEntityToFirestore = async (entData: Omit<Entity, "id" | "createdAt" | "userId">, userId: string): Promise<Entity> => {
  const path = "entities";
  const timestamp = Date.now();
  const id = `ent-custom-${timestamp}-${Math.random().toString(36).substr(2, 5)}`;
  const newEnt: Entity & { userId: string } = {
    ...entData,
    id,
    userId,
    createdAt: timestamp,
  };

  try {
    await setDoc(doc(db, path, id), newEnt);
    return newEnt;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
    throw error;
  }
};

// Update Entity
export const updateEntityInFirestore = async (entity: Entity): Promise<void> => {
  const path = "entities";
  const id = entity.id;
  try {
    await setDoc(doc(db, path, id), entity);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
    throw error;
  }
};

// Update Task (Full document replacement)
export const updateTaskInFirestore = async (task: Task): Promise<void> => {
  const path = "tasks";
  const id = task.id;
  try {
    await setDoc(doc(db, path, id), task);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
    throw error;
  }
};


// Delete Entity and delete all tasks linked to this entity (cascade delete)
export const deleteEntityFromFirestore = async (entityId: string, userId: string): Promise<void> => {
  const entPath = "entities";
  const taskPath = "tasks";

  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, entPath, entityId));

    // Also get all tasks with this entityId & userId
    const q = query(
      collection(db, taskPath),
      where("userId", "==", userId),
      where("entityId", "==", entityId)
    );
    const tasksSnapshot = await getDocs(q);
    tasksSnapshot.forEach((taskDoc) => {
      batch.delete(doc(db, taskPath, taskDoc.id));
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${entPath}/${entityId}`);
    throw error;
  }
};

// Fetch Tasks
export const fetchUserTasks = async (userId: string): Promise<Task[]> => {
  const path = "tasks";
  try {
    const q = query(collection(db, path), where("userId", "==", userId));
    const querySnapshot = await getDocs(q);
    const results: Task[] = [];
    querySnapshot.forEach((doc) => {
      results.push(doc.data() as Task);
    });
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
};

// Save newly generated recurring tasks to Firestore
export const saveBulkTasksToFirestore = async (tasks: Task[]): Promise<void> => {
  const path = "tasks";
  const batch = writeBatch(db);

  tasks.forEach((task) => {
    const docRef = doc(db, path, task.id);
    batch.set(docRef, task);
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
};

// Add / Edit Single Task
export const saveTaskInFirestore = async (
  taskData: Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt" | "userId"> & { id?: string },
  userId: string
): Promise<Task> => {
  const path = "tasks";
  const timestamp = Date.now();

  if (taskData.id) {
    // Editing existing task
    const id = taskData.id;
    // We fetch existing document first to preserve fields like createdAt and ensure immutability
    const taskDocRef = doc(db, path, id);
    const updatedTask = {
      ...taskData,
      userId,
      updatedAt: timestamp,
    };

    try {
      await updateDoc(taskDocRef, updatedTask);
      return updatedTask as unknown as Task;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
      throw error;
    }
  } else {
    // Create new task
    const id = `task-custom-${timestamp}-${Math.random().toString(36).substr(2, 5)}`;
    const newTask = {
      ...taskData,
      id,
      userId,
      createdAt: timestamp,
      updatedAt: timestamp,
      completedAt: taskData.status === "selesai" ? timestamp : null,
    };

    try {
      await setDoc(doc(db, path, id), newTask);
      return newTask as unknown as Task;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${path}/${id}`);
      throw error;
    }
  }
};

// Update Task status only
export const updateTaskStatusInFirestore = async (taskId: string, newStatus: Task["status"]): Promise<void> => {
  const path = "tasks";
  const timestamp = Date.now();
  const updateData = {
    status: newStatus,
    updatedAt: timestamp,
    completedAt: newStatus === "selesai" ? timestamp : null,
  };

  try {
    await updateDoc(doc(db, path, taskId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${taskId}`);
    throw error;
  }
};

// Delete single Task
export const deleteTaskFromFirestore = async (taskId: string): Promise<void> => {
  const path = "tasks";
  try {
    await deleteDoc(doc(db, path, taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${path}/${taskId}`);
    throw error;
  }
};
