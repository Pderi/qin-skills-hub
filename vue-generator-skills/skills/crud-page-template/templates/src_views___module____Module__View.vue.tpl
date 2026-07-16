<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { use__Module__Store } from '../../stores/__module__'

const store = use__Module__Store()
const { loading, loadError, errorText, list, total, page, pageSize, query, toastText, showCreateModal, showEditModal, form } = storeToRefs(store)

const handleEsc = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && (showCreateModal.value || showEditModal.value)) {
    store.closeModals()
  }
}

const handleSearch = async () => {
  page.value = 1
  await store.loadList()
}

const handlePrev = async () => {
  if (page.value <= 1 || loading.value) return
  page.value -= 1
  await store.loadList()
}

const handleNext = async () => {
  if (page.value * pageSize.value >= total.value || loading.value) return
  page.value += 1
  await store.loadList()
}

const canSubmit = computed(() => !!(form.value as any)?.name?.trim?.() && !!(form.value as any)?.code?.trim?.())

onMounted(async () => {
  await store.loadList()
  window.addEventListener('keydown', handleEsc)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleEsc)
})
</script>

<template>
  <div class="page-shell">
    <div class="header-row">
      <h2 class="page-title">__Module__管理</h2>
      <div class="header-actions">
        <button class="btn btn-outline" type="button" @click="store.exportList">导出 Excel</button>
        <button class="btn btn-primary" type="button" @click="store.openCreate">新建__Module__</button>
      </div>
    </div>

    <section class="card query-card">
      <div class="query-grid">
        <div class="form-group">
          <label class="form-label">关键词</label>
          <input v-model="query.keyword" class="form-input" type="text" placeholder="输入关键词" />
        </div>
        <div class="form-group">
          <label class="form-label">状态</label>
          <select v-model="query.status" class="form-input">
            <option value="">全部状态</option>
            <option value="enabled">启用</option>
            <option value="disabled">禁用</option>
          </select>
        </div>
      </div>
      <div class="query-actions">
        <button class="btn btn-outline" type="button" @click="store.resetQuery">重置</button>
        <button class="btn btn-primary" type="button" @click="handleSearch">查询</button>
      </div>
    </section>

    <section class="card table-card">
      <div v-if="loadError && !loading" class="error-state">
        <div class="error-title">数据加载失败</div>
        <div class="error-desc">{{ errorText || '请稍后重试' }}</div>
        <button class="btn btn-outline btn-sm" type="button" @click="store.loadList">重试</button>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>ID</th>
            <th>名称</th>
            <th>标识</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="(row as any).id">
            <td>{{ (row as any).id }}</td>
            <td>{{ (row as any).name }}</td>
            <td>{{ (row as any).code }}</td>
            <td>
              <span class="tag" :class="(row as any).status === 'enabled' ? 'tag-green' : 'tag-gray'">
                {{ (row as any).status === 'enabled' ? '启用' : '禁用' }}
              </span>
            </td>
            <td>{{ (row as any).updatedAt }}</td>
            <td>
              <div class="op-actions">
                <button class="btn btn-ghost btn-sm" type="button" @click="store.openEdit(row as any)">编辑</button>
                <button class="btn btn-ghost btn-sm danger" type="button" @click="store.removeById((row as any).id)">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="!loading && list.length === 0">
            <td colspan="6" class="empty-cell">暂无数据</td>
          </tr>
        </tbody>
      </table>
      <div v-if="!loadError" class="pager">
        <span>共 {{ total }} 条</span>
        <button class="btn btn-outline btn-sm" type="button" :disabled="page <= 1 || loading" @click="handlePrev">上一页</button>
        <span>{{ page }}</span>
        <button class="btn btn-outline btn-sm" type="button" :disabled="page * pageSize >= total || loading" @click="handleNext">下一页</button>
      </div>
    </section>

    <div v-if="showCreateModal" class="modal-mask" @click.self="store.closeModals">
      <div class="modal">
        <div class="modal-header">
          <h3>新建__Module__</h3>
          <button class="modal-close" type="button" @click="store.closeModals">×</button>
        </div>
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">名称</label>
              <input v-model="(form as any).name" class="form-input" type="text" placeholder="请输入名称" />
            </div>
            <div class="form-group">
              <label class="form-label">标识</label>
              <input v-model="(form as any).code" class="form-input" type="text" placeholder="请输入标识" />
            </div>
            <div class="form-group">
              <label class="form-label">状态</label>
              <select v-model="(form as any).status" class="form-input">
                <option value="enabled">启用</option>
                <option value="disabled">禁用</option>
              </select>
            </div>
            <div class="form-group col-2">
              <label class="form-label">备注</label>
              <textarea v-model="(form as any).remark" class="form-input textarea" placeholder="请输入备注（选填）" />
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" type="button" @click="store.closeModals">取消</button>
          <button class="btn btn-primary" type="button" :disabled="!canSubmit" @click="store.submitCreate">创建</button>
        </div>
      </div>
    </div>

    <div v-if="showEditModal" class="modal-mask" @click.self="store.closeModals">
      <div class="modal">
        <div class="modal-header">
          <h3>编辑__Module__</h3>
          <button class="modal-close" type="button" @click="store.closeModals">×</button>
        </div>
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">名称</label>
              <input v-model="(form as any).name" class="form-input" type="text" placeholder="请输入名称" />
            </div>
            <div class="form-group">
              <label class="form-label">标识</label>
              <input v-model="(form as any).code" class="form-input" type="text" placeholder="请输入标识" />
            </div>
            <div class="form-group">
              <label class="form-label">状态</label>
              <select v-model="(form as any).status" class="form-input">
                <option value="enabled">启用</option>
                <option value="disabled">禁用</option>
              </select>
            </div>
            <div class="form-group col-2">
              <label class="form-label">备注</label>
              <textarea v-model="(form as any).remark" class="form-input textarea" placeholder="请输入备注（选填）" />
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-outline" type="button" @click="store.closeModals">取消</button>
          <button class="btn btn-primary" type="button" :disabled="!canSubmit" @click="store.submitEdit">保存</button>
        </div>
      </div>
    </div>

    <div v-if="toastText" class="toast" role="status" aria-live="polite">
      <template v-if="toastText.includes('｜')">
        <div class="toast-title">{{ toastText.split('｜')[0] }}</div>
        <div class="toast-desc">{{ toastText.split('｜').slice(1).join('｜') }}</div>
      </template>
      <template v-else>
        <div class="toast-title">{{ toastText }}</div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.page-shell { display: grid; gap: 16px; background: #f8fafc; padding: 8px; border-radius: 12px; }
.header-row { display: flex; align-items: center; justify-content: space-between; }
.page-title { margin: 0; font-size: 24px; font-weight: 700; color: #111827; }
.header-actions { display: flex; gap: 8px; }
.card { border-radius: 12px; border: 1px solid #e5e7eb; background: #fff; }
.query-card { background: #f8faff; border-color: #e8ecf3; padding: 14px; }
.query-grid { display: grid; grid-template-columns: repeat(2, minmax(220px, 320px)); gap: 12px; }
.query-actions { margin-top: 12px; display: flex; justify-content: flex-end; gap: 8px; }
.form-group { display: flex; flex-direction: column; gap: 6px; }
.form-label { font-size: 12px; color: #374151; font-weight: 500; }
.form-input { width: 100%; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; color: #111827; font-size: 13px; padding: 8px 10px; }
.table { width: 100%; min-width: 100%; border-collapse: collapse; table-layout: auto; }
.table-card {
  overflow-x: auto;
  overflow-y: hidden;
  background: #fcfdff;
  border-color: #e8ecf3;
}
th, td { padding: 12px 14px; border-bottom: 1px solid #e5e7eb; text-align: left; font-size: 13px; color: #334155; min-width: 120px; white-space: nowrap; }
th:last-child, td:last-child { min-width: 140px; }
th { background: #f3f6fb; color: #64748b; font-weight: 600; }
tbody tr:hover { background: #f8fafc; }
.empty-cell { text-align: center; color: #9ca3af; padding: 24px 0; }
.error-state {
  margin: 14px;
  border: 1px solid #fecaca;
  background: #fff1f2;
  color: #9f1239;
  border-radius: 10px;
  padding: 14px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.error-title { font-weight: 600; font-size: 13px; }
.error-desc { font-size: 12px; opacity: 0.92; flex: 1; }
.op-actions { display: flex; gap: 6px; }
.pager { display: flex; gap: 8px; align-items: center; justify-content: flex-end; padding: 12px 14px; }
.tag { display: inline-flex; align-items: center; border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 500; }
.tag-green { background: #dcfce7; color: #166534; }
.tag-gray { background: #f3f4f6; color: #4b5563; }
.btn { border-radius: 8px; border: none; cursor: pointer; transition: 0.15s; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { padding: 5px 12px; font-size: 12px; }
.btn-primary { background: #4f46e5; color: #fff; padding: 8px 14px; font-size: 13px; }
.btn-primary:hover:not(:disabled) { background: #4338ca; }
.btn-outline { background: #fff; border: 1px solid #d1d5db; color: #374151; padding: 8px 14px; font-size: 13px; }
.btn-outline:hover:not(:disabled) { background: #f9fafb; }
.btn-ghost { background: transparent; color: #4b5563; }
.btn-ghost:hover { background: #f3f4f6; }
.btn-ghost.danger { color: #dc2626; }
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.form-group.col-2 { grid-column: span 2; }
.textarea { min-height: 84px; resize: vertical; }
.modal-mask { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.35); display: flex; align-items: center; justify-content: center; z-index: 50; }
.modal {
  width: min(620px, calc(100vw - 24px));
  max-height: calc(100vh - 48px);
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
  display: flex;
  flex-direction: column;
}
.modal-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #e5e7eb; padding: 12px 14px; }
.modal-header h3 { margin: 0; font-size: 15px; font-weight: 600; }
.modal-close { width: 28px; height: 28px; border: none; background: transparent; color: #6b7280; border-radius: 6px; cursor: pointer; }
.modal-close:hover { background: #f3f4f6; }
.modal-body { padding: 14px; overflow-y: auto; min-height: 0; }
.modal-footer {
  border-top: 1px solid #e5e7eb;
  padding: 10px 14px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  background: #fff;
  position: sticky;
  bottom: 0;
}
.toast { position: fixed; right: 24px; bottom: 24px; background: #111827; color: #fff; padding: 10px 12px; border-radius: 8px; min-width: 220px; z-index: 80; }
.toast-title { font-weight: 600; font-size: 13px; }
.toast-desc { opacity: 0.92; font-size: 12px; margin-top: 2px; }
</style>
