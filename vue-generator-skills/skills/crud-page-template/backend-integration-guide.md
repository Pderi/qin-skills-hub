# CRUD Backend Integration Guide

This guide explains how to switch generated CRUD modules from mock mode to backend-ready mode.

## 1) Goal

Keep page/view/store behavior unchanged, and replace only API module implementation.

## 2) Replace points

For module `__module__`, replace in:

- `src/api/modules/__module__.ts`

Methods to wire:

- `get__Module__List`
- `create__Module__Item`
- `update__Module__Item`
- `delete__Module__Item`
- `export__Module__Excel` (optional)

## 3) Keep frontend contracts stable

List request:

- `page`, `pageSize`, query fields

List response:

- `list`, `total`, `page`, `pageSize`

If backend fields differ, map them in API layer.

## 4) Typical mapping

Backend:

- request: `current`, `size`
- response: `records`, `totalCount`, `current`, `size`

Map:

- `page -> current`
- `pageSize -> size`
- `records -> list`
- `totalCount -> total`

## 5) Export strategy

If backend export returns Blob:

1. call export endpoint with current query
2. return Blob to store
3. download through shared helper (`downloadBlob`)

If backend returns URL:

1. read download URL
2. trigger browser download

## 6) Error handling

Normalize backend errors to project toast style:

- `xxx失败｜<reason>`

## 7) Acceptance checklist (backend-ready)

- List/query/reset/pagination works with real data
- Create/edit/delete works with real endpoints
- Export works (file downloaded)
- Auth and permission errors are visible to users
- `npm run build` passes
