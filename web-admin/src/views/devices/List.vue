<template>
  <div>
    <el-card class="card-container" style="margin-bottom: 16px">
      <el-form :inline="true">
        <el-form-item label="状态">
          <el-select v-model="filters.status" clearable placeholder="全部" style="width: 120px">
            <el-option label="在线" value="ONLINE" /><el-option label="待新建" value="OFFLINE" />
            <el-option label="故障" value="FAULT" /><el-option label="维护中" value="MAINTENANCE" />
          </el-select>
        </el-form-item>
        <el-form-item label="区域">
          <el-select v-model="filterRegion" clearable placeholder="全部区域" style="width: 130px" @change="onFilterRegionChange">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="项目">
          <el-select v-model="filters.categoryId" clearable placeholder="全部项目" style="width: 160px" @change="loadData">
            <el-option v-for="c in filterProjects" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item><el-input v-model="filters.keyword" placeholder="编号/名称/位置" clearable /></el-form-item>
        <el-form-item><el-button type="primary" @click="loadData"><el-icon><Search /></el-icon> 查询</el-button></el-form-item>
        <el-form-item style="float: right" v-if="userStore.isManager">
          <el-button @click="downloadTemplate"><el-icon><Download /></el-icon> 模板</el-button>
          <el-button @click="showImport"><el-icon><Upload /></el-icon> CSV 导入</el-button>
            <el-button type="warning" @click="showNewBuildImport"><el-icon><Upload /></el-icon> 新建设备导入</el-button>
          <el-button type="primary" @click="showCreate"><el-icon><Plus /></el-icon> 添加设备</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="card-container">
      <el-table :data="devices" v-loading="loading" empty-text="暂无设备数据">
        <el-table-column label="编号" prop="code" width="120"><template #default="{ row }"><b>{{ row.code }}</b></template></el-table-column>
        <el-table-column label="名称" prop="name" />
        <el-table-column label="分类" width="130"><template #default="{ row }"><el-tag v-if="row.category?.name" :type="categoryType(row.category.name)" size="small">{{ row.category.name }}</el-tag><span v-else>-</span></template></el-table-column>
        <el-table-column label="位置" prop="location"><template #default="{ row }">{{ row.location || '-' }}</template></el-table-column>
        <el-table-column label="IP" prop="ipAddress" width="130"><template #default="{ row }">{{ row.ipAddress || '-' }}</template></el-table-column>
        <el-table-column label="状态" prop="status" width="100">
          <template #default="{ row }"><el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag></template>
        </el-table-column>
        <el-table-column label="工单数" width="80"><template #default="{ row }">{{ row._count?.tickets || 0 }}</template></el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="showEdit(row)">编辑</el-button>
            <el-popconfirm v-if="userStore.userInfo?.role === 'ADMIN'" title="确认删除？" @confirm="handleDelete(row)">
              <template #reference><el-button size="small" type="danger">删除</el-button></template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
      <div style="margin-top: 16px; display: flex; justify-content: flex-end">
        <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize" :total="pagination.total" layout="total, prev, pager, next" @change="loadData" />
      </div>
    </el-card>

    <!-- 创建/编辑设备 -->
    <el-dialog v-model="modalVisible" :title="isEdit ? '编辑设备' : '添加设备'" width="600px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="设备编号"><el-input v-model="form.code" :disabled="isEdit" /></el-form-item>
        <el-form-item label="设备名称"><el-input v-model="form.name" /></el-form-item>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="区域分类">
              <el-select v-model="selectedRegion" clearable placeholder="选择区域" style="width: 100%" @change="onRegionChange">
                <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="设备分类">
              <el-select v-model="form.categoryId" clearable placeholder="选择设备类型" style="width: 100%" @change="onChildCategoryChange">
                <el-option v-for="c in childCategories" :key="c.id" :label="c.name" :value="c.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12"><el-form-item label="IP 地址"><el-input v-model="form.ipAddress" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="安装位置"><el-input v-model="form.location" placeholder="可留空" /></el-form-item>
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="经度"><el-input-number v-model="form.longitude" :precision="6" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="纬度"><el-input-number v-model="form.latitude" :precision="6" style="width: 100%" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="品牌"><el-input v-model="form.manufacturer" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="型号"><el-input v-model="form.model" /></el-form-item></el-col>
        </el-row>
        <!-- 建设工单信息 -->
        <template v-if="isEdit">
          <el-divider content-position="left">建设工单信息</el-divider>
          <el-row :gutter="16">
            <el-col :span="8"><el-form-item label="放线(米)"><el-input-number v-model="form.cableMeters" :precision="1" :min="0" style="width: 100%" /></el-form-item></el-col>
            <el-col :span="8">
              <el-form-item label="搭电方式">
                <el-select v-model="form.powerType" clearable placeholder="请选择" style="width: 100%">
                  <el-option label="开表" value="open_meter" />
                  <el-option label="协商用电" value="negotiate" />
                  <el-option label="其他" value="other" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="是否立杆">
                <el-switch v-model="form.poleInstalled" active-text="已立杆" inactive-text="未立杆" />
              </el-form-item>
            </el-col>
          </el-row>
          <!-- 开表：显示表号 -->
          <el-row :gutter="16" v-if="form.powerType === 'open_meter'">
            <el-col :span="8"><el-form-item label="表号"><el-input v-model="form.meterNo" /></el-form-item></el-col>
          </el-row>
          <!-- 协商用电：显示联系人和联系方式 -->
          <el-row :gutter="16" v-if="form.powerType === 'negotiate'">
            <el-col :span="8"><el-form-item label="联系人"><el-input v-model="form.contactName" /></el-form-item></el-col>
            <el-col :span="8"><el-form-item label="联系方式"><el-input v-model="form.contactPhone" /></el-form-item></el-col>
          </el-row>
        </template>
        <el-form-item label="备注"><el-input v-model="form.remark" type="textarea" :rows="2" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="modalVisible = false">取消</el-button><el-button type="primary" @click="handleSave" :loading="saving">保存</el-button></template>
    </el-dialog>

    <!-- CSV 导入 -->
    <el-dialog v-model="importVisible" title="CSV 导入设备" width="500px">
      <div style="margin-bottom: 16px">
        <p><b>CSV 格式要求:</b></p>
        <p>必填列: <code>设备编号</code>、<code>设备名称</code>、<code>经度</code>、<code>纬度</code></p>
        <p>可选列: <code>区域</code>、<code>设备分类</code>、<code>位置</code>、<code>类型</code>、<code>坐标来源</code></p>
        <p style="color: #909399; font-size: 12px">区域和设备分类请使用系统中已有的分类名称（如：广安区、天网赋能项目）</p>
        <p style="color: #909399; font-size: 12px">编号已存在的设备会更新信息，不存在则新建</p>
      </div>
      <el-upload
        ref="uploadRef"
        drag
        :auto-upload="false"
        :limit="1"
        accept=".csv"
        :on-change="onFileChange"
      >
        <el-icon size="40"><Upload /></el-icon>
        <div>拖拽 CSV 文件到此处，或<em>点击选择</em></div>
      </el-upload>
      <template #footer>
        <el-button @click="importVisible = false">取消</el-button>
        <el-button type="primary" @click="handleImport" :loading="importing">开始导入</el-button>
      </template>
    </el-dialog>

    <!-- 新建设备导入对话框 -->
    <el-dialog v-model="newBuildImportVisible" title="CSV 批量导入新建设备" width="550px">
      <div style="margin-bottom: 16px; background: #fdf6ec; padding: 12px; border-radius: 4px; border: 1px solid #faecd8">
        <p style="margin: 0 0 8px; color: #e6a23c; font-weight: bold">🏗️ 新建设备导入</p>
        <p style="margin: 0; font-size: 13px; color: #666">导入后设备状态为「待建设」，并自动为每台设备创建建设工单（4步流程：基础→放线→立杆→安装调试）</p>
      </div>
      <div style="margin-bottom: 16px">
        <p style="font-size: 13px; color: #666">必填: <code>设备编号</code> <code>设备名称</code> <code>经度</code> <code>纬度</code> | 可选: <code>区域</code> <code>设备分类</code> <code>位置描述</code> <code>负责人</code> <code>坐标来源</code></p>
      </div>
      <el-upload drag :auto-upload="false" :limit="1" accept=".csv" :on-change="onNewBuildFileChange" :file-list="newBuildFileList">
        <el-icon style="font-size: 48px; color: #409eff"><UploadFilled /></el-icon>
        <div>拖拽 CSV 文件到此处，或点击上传</div>
        <template #tip><div style="margin-top: 8px; color: #999; font-size: 12px">仅支持 .csv 格式文件</div></template>
      </el-upload>
      <template #footer>
        <el-button type="success" @click="downloadNewBuildTemplate"><el-icon><Download /></el-icon> 下载模板</el-button>
        <el-button @click="newBuildImportVisible = false">取消</el-button>
        <el-button type="warning" @click="handleNewBuildImport" :loading="newBuildImporting">开始导入并创建工单</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { deviceApi, categoryApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { ElMessage } from 'element-plus';

const userStore = useUserStore();
const loading = ref(false);
const saving = ref(false);
const importing = ref(false)
const newBuildImportVisible = ref(false)
const newBuildFileList = ref<any[]>([])
const newBuildImporting = ref(false);
const devices = ref<any[]>([]);
const categories = ref<any[]>([]);
const filterProjects = ref<any[]>([]);
const filterRegion = ref('');
const childCategories = ref<any[]>([]);
const selectedRegion = ref('');
const modalVisible = ref(false);
const importVisible = ref(false);
const isEdit = ref(false);
const uploadRef = ref();
let editId = '';
let importFile: File | null = null;

const filters = reactive({ status: '', keyword: '', categoryId: '' });
const pagination = reactive({ page: 1, pageSize: 20, total: 0 });
const form = reactive<any>({
  code: '', name: '', type: '', categoryId: '', location: '',
  longitude: undefined, latitude: undefined, ipAddress: '',
  manufacturer: '', model: '', remark: '',
  cableMeters: null, powerType: '', meterNo: '', contactName: '', contactPhone: '', poleInstalled: false,
});

const statusMap: Record<string, any> = {
  ONLINE: { text: '在线', type: 'success' }, OFFLINE: { text: '待新建', type: 'warning' },
  FAULT: { text: '故障', type: 'danger' }, MAINTENANCE: { text: '维护中', type: 'warning' },
};
const statusText = (s: string) => statusMap[s]?.text || s;
const statusType = (s: string) => statusMap[s]?.type || '';
const catTypeMap: Record<string, string> = { '天网赋能项目': '', '天网维护': 'success', '雪亮维护': 'warning', '2025天网新建': 'danger' };
const categoryType = (name: string) => catTypeMap[name] ?? 'info';
const powerTypeMap: Record<string, string> = { open_meter: '开表', negotiate: '协商用电', other: '其他' };
const powerTypeText = (s: string) => powerTypeMap[s] || s || '-';

function downloadTemplate() {
  const csv = deviceApi.getCsvTemplate();
  csv.then((res: any) => {
    const blob = new Blob([res.data.csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = res.data.filename || '设备导入模板.csv';
    a.click();
    URL.revokeObjectURL(url);
  });
}

async function loadData() {
  loading.value = true;
  try {
    const res = await deviceApi.list({ ...filters, page: pagination.page, pageSize: pagination.pageSize });
    devices.value = res.data.list;
    pagination.total = res.data.total;
  } finally { loading.value = false; }
}

async function loadCategories() {
  const res = await categoryApi.regions();
  categories.value = res.data;
}

async function onRegionChange(regionId: string) {
  selectedRegion.value = regionId;
  form.categoryId = '';
  form.type = '';
  childCategories.value = [];
  if (regionId) {
    const res = await categoryApi.projects(regionId);
    childCategories.value = res.data;
  }
}

function onChildCategoryChange(childId: string) {
  form.categoryId = childId;
  const child = childCategories.value.find((c: any) => c.id === childId);
  form.type = child ? child.name : '';
}

async function onFilterRegionChange(regionId: string) {
  filterRegion.value = regionId;
  filters.categoryId = '';
  filterProjects.value = [];
  if (regionId) {
    const res = await categoryApi.projects(regionId);
    filterProjects.value = res.data;
  }
  loadData();
}

function showCreate() {
  isEdit.value = false;
  editId = '';
  Object.assign(form, { code: '', name: '', type: '', categoryId: '', location: '', longitude: undefined, latitude: undefined, ipAddress: '', manufacturer: '', model: '', remark: '', cableMeters: null, powerType: '', meterNo: '', contactName: '', contactPhone: '', poleInstalled: false, referencePhoto: '', powerPhoto: '' });
  selectedRegion.value = '';
  childCategories.value = [];
  modalVisible.value = true;
}

async function showEdit(row: any) {
  isEdit.value = true;
  editId = row.id;
  const cat = row.category || {};
  selectedRegion.value = cat.parentId || '';
  if (cat.parentId) {
    const res = await categoryApi.projects(cat.parentId);
    childCategories.value = res.data;
  } else {
    childCategories.value = [];
  }
  Object.assign(form, { code: row.code, name: row.name, type: row.type || '', categoryId: row.categoryId || '', location: row.location || '', longitude: row.longitude, latitude: row.latitude, ipAddress: row.ipAddress || '', manufacturer: row.manufacturer || '', model: row.model || '', remark: row.remark || '', cableMeters: row.cableMeters, powerType: row.powerType, meterNo: row.meterNo, contactName: row.contactName, contactPhone: row.contactPhone, poleInstalled: row.poleInstalled, referencePhoto: row.referencePhoto || '', powerPhoto: row.powerPhoto || '' });
  modalVisible.value = true;
}

async function handleSave() {
  saving.value = true;
  try {
    if (isEdit.value) { await deviceApi.update(editId, form); ElMessage.success('更新成功'); }
    else { await deviceApi.create(form); ElMessage.success('添加成功'); }
    modalVisible.value = false;
    loadData();
  } finally { saving.value = false; }
}

async function handleDelete(row: any) {
  await deviceApi.delete(row.id);
  ElMessage.success('删除成功');
  loadData();
}

function showImport() { importVisible.value = true; importFile = null; }

function onFileChange(file: any) { importFile = file.raw; }

async function handleImport() {
  if (!importFile) { ElMessage.warning('请选择 CSV 文件'); return; }
  importing.value = true;
  try {
    const formData = new FormData();
    formData.append('file', importFile);
    const res = await deviceApi.importCsv(formData);
    ElMessage.success(res.message);
    importVisible.value = false;
    loadData();
  } finally { importing.value = false; }
}

let newBuildImportFile: File | null = null;

function showNewBuildImport() { 
  newBuildImportVisible.value = true; 
  newBuildFileList.value = []; 
  newBuildImportFile = null; 
}

function onNewBuildFileChange(file: any) { 
  newBuildImportFile = file.raw; 
  newBuildFileList.value = [file]; 
}

async function downloadNewBuildTemplate() {
  try {
    const res = await deviceApi.getCsvTemplateNewBuild();
    const blob = new Blob(['\uFEFF' + res.data.csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = res.data.filename || '新建设备导入模板.csv';
    a.click();
    URL.revokeObjectURL(url);
  } catch(e: any) {
    ElMessage.error(e.message || '下载失败');
  }
}

async function handleNewBuildImport() {
  if (!newBuildImportFile) { ElMessage.warning('请先选择 CSV 文件'); return; }
  newBuildImporting.value = true;
  try {
    const formData = new FormData();
    formData.append('file', newBuildImportFile);
    const res = await deviceApi.importNewBuild(formData);
    ElMessage.success(res.message || '导入成功');
    newBuildImportVisible.value = false;
    newBuildFileList.value = [];
    loadData();
  } catch(e: any) {
    ElMessage.error(e.message || '导入失败');
  } finally {
    newBuildImporting.value = false;
  }
}

onMounted(() => { loadData(); loadCategories(); });
</script>

<style scoped>
.card-container { margin-bottom: 0; }
</style>
