import { nav } from './en/nav';
import { common } from './en/common';
import { home } from './en/home';
import { maintenance } from './en/maintenance';
import { auth } from './en/auth';
import { quests } from './en/quests';
import { questRunner } from './en/questRunner';
import { questions } from './en/questions';
import { profile } from './en/profile';
import { history } from './en/history';
import { results } from './en/results';
import { educator } from './en/educator';
import { admin } from './en/admin';

export const en = {
  nav,
  common,
  home,
  maintenance,
  auth,
  quests,
  questRunner,
  questions,
  profile,
  history,
  results,
  educator,
  admin
};

export type TranslationDictionary = typeof en;
