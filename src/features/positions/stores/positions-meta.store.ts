import { create } from "zustand";

import {
  INITIAL_DEPARTMENTS,
  INITIAL_HIRING_MANAGERS,
  INITIAL_RECRUITERS,
} from "@/features/positions/constants/mock-positions";
import type {
  CreateRecruiterInput,
  EntityResult,
  Recruiter,
} from "@/features/positions/types/entity.types";
import type {
  CreateDepartmentInput,
  CreateHiringManagerInput,
  Department,
  HiringManager,
} from "@/features/positions/types/position.types";
import {
  isDuplicateEmail,
  isDuplicateName,
} from "@/features/positions/utils/entity-validation";

interface PositionsMetaStore {
  departments: Department[];
  hiringManagers: HiringManager[];
  recruiters: Recruiter[];
  addDepartment: (input: CreateDepartmentInput) => EntityResult<Department>;
  addHiringManager: (input: CreateHiringManagerInput) => EntityResult<HiringManager>;
  addRecruiter: (input: CreateRecruiterInput) => EntityResult<Recruiter>;
}

export const usePositionsMetaStore = create<PositionsMetaStore>((set, get) => ({
  departments: INITIAL_DEPARTMENTS,
  hiringManagers: INITIAL_HIRING_MANAGERS,
  recruiters: INITIAL_RECRUITERS,

  addDepartment: (input) => {
    const name = input.name.trim();
    const description = input.description.trim();

    if (!name) {
      return { ok: false, error: "Department name is required", field: "name" };
    }

    const { departments } = get();
    if (isDuplicateName(name, departments.map((d) => d.name))) {
      return { ok: false, error: "A department with this name already exists", field: "name" };
    }

    const department: Department = {
      id: `dept-${Date.now()}`,
      name,
      description,
    };

    set((state) => ({ departments: [...state.departments, department] }));
    return { ok: true, entity: department };
  },

  addHiringManager: (input) => {
    const fullName = input.fullName.trim();
    const email = input.email.trim();
    const department = input.department.trim();

    if (!fullName) {
      return { ok: false, error: "Full name is required", field: "fullName" };
    }
    if (!email) {
      return { ok: false, error: "Email is required", field: "email" };
    }
    if (!department) {
      return { ok: false, error: "Department is required", field: "department" };
    }

    const { hiringManagers } = get();
    if (isDuplicateName(fullName, hiringManagers.map((m) => m.fullName))) {
      return { ok: false, error: "A hiring manager with this name already exists", field: "fullName" };
    }
    if (isDuplicateEmail(email, hiringManagers.map((m) => m.email))) {
      return { ok: false, error: "This email is already in use", field: "email" };
    }

    const manager: HiringManager = {
      id: `hm-${Date.now()}`,
      fullName,
      email,
      department,
    };

    set((state) => ({ hiringManagers: [...state.hiringManagers, manager] }));
    return { ok: true, entity: manager };
  },

  addRecruiter: (input) => {
    const fullName = input.fullName.trim();
    const email = input.email.trim();
    const phone = input.phone.trim();
    const department = input.department.trim();

    if (!fullName) {
      return { ok: false, error: "Full name is required", field: "fullName" };
    }
    if (!email) {
      return { ok: false, error: "Email is required", field: "email" };
    }
    if (!phone) {
      return { ok: false, error: "Phone is required", field: "phone" };
    }
    if (!department) {
      return { ok: false, error: "Department is required", field: "department" };
    }

    const { recruiters } = get();
    if (isDuplicateName(fullName, recruiters.map((r) => r.fullName))) {
      return { ok: false, error: "A recruiter with this name already exists", field: "fullName" };
    }
    if (isDuplicateEmail(email, recruiters.map((r) => r.email))) {
      return { ok: false, error: "This email is already in use", field: "email" };
    }

    const recruiter: Recruiter = {
      id: `rec-${Date.now()}`,
      fullName,
      email,
      phone,
      department,
      role: input.role,
    };

    set((state) => ({ recruiters: [...state.recruiters, recruiter] }));
    return { ok: true, entity: recruiter };
  },
}));
