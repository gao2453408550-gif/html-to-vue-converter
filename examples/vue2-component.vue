<template>
  <div class="user-profile">
    <el-card class="profile-card">
      <div slot="header" class="clearfix">
        <span>用户信息</span>
        <el-button style="float: right" type="primary" size="small" @click="editMode = true">
          编辑
        </el-button>
      </div>
      
      <el-form :model="userForm" label-width="80px" v-if="editMode">
        <el-form-item label="姓名">
          <el-input v-model="userForm.name"></el-input>
        </el-form-item>
        
        <el-form-item label="邮箱">
          <el-input v-model="userForm.email"></el-input>
        </el-form-item>
        
        <el-form-item label="电话">
          <el-input v-model="userForm.phone"></el-input>
        </el-form-item>
        
        <el-form-item label="性别">
          <el-radio-group v-model="userForm.gender">
            <el-radio label="male">男</el-radio>
            <el-radio label="female">女</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="爱好">
          <el-checkbox-group v-model="userForm.hobbies">
            <el-checkbox label="reading">阅读</el-checkbox>
            <el-checkbox label="music">音乐</el-checkbox>
            <el-checkbox label="sports">运动</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="saveProfile">保存</el-button>
          <el-button @click="cancelEdit">取消</el-button>
        </el-form-item>
      </el-form>
      
      <div v-else class="profile-info">
        <div class="info-item">
          <label>姓名：</label>
          <span>{{ user.name }}</span>
        </div>
        <div class="info-item">
          <label>邮箱：</label>
          <span>{{ user.email }}</span>
        </div>
        <div class="info-item">
          <label>电话：</label>
          <span>{{ user.phone }}</span>
        </div>
        <div class="info-item">
          <label>性别：</label>
          <span>{{ user.gender === 'male' ? '男' : '女' }}</span>
        </div>
        <div class="info-item">
          <label>爱好：</label>
          <span>{{ hobbiesText }}</span>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script>
import { mapGetters, mapActions } from 'vuex';

export default {
  name: 'UserProfile',
  
  props: {
    userId: {
      type: String,
      required: true
    }
  },
  
  data() {
    return {
      editMode: false,
      userForm: {
        name: '',
        email: '',
        phone: '',
        gender: 'male',
        hobbies: []
      },
      hobbyMap: {
        reading: '阅读',
        music: '音乐',
        sports: '运动'
      }
    };
  },
  
  computed: {
    ...mapGetters(['currentUser']),
    
    user() {
      return this.currentUser || {
        name: '张三',
        email: 'zhangsan@example.com',
        phone: '13800138000',
        gender: 'male',
        hobbies: ['reading', 'music']
      };
    },
    
    hobbiesText() {
      return this.user.hobbies
        .map(h => this.hobbyMap[h])
        .join('、');
    }
  },
  
  watch: {
    user: {
      immediate: true,
      deep: true,
      handler(newUser) {
        this.userForm = { ...newUser };
      }
    }
  },
  
  created() {
    this.fetchUser(this.userId);
  },
  
  mounted() {
    console.log('UserProfile mounted');
  },
  
  methods: {
    ...mapActions(['fetchUser', 'updateUser']),
    
    async saveProfile() {
      try {
        await this.updateUser({
          id: this.userId,
          data: this.userForm
        });
        this.$message.success('保存成功');
        this.editMode = false;
      } catch (error) {
        this.$message.error('保存失败：' + error.message);
      }
    },
    
    cancelEdit() {
      this.userForm = { ...this.user };
      this.editMode = false;
    }
  }
};
</script>

<style scoped>
.user-profile {
  padding: 20px;
}

.profile-card {
  max-width: 600px;
  margin: 0 auto;
}

.clearfix:before,
.clearfix:after {
  display: table;
  content: "";
}

.clearfix:after {
  clear: both;
}

.profile-info {
  padding: 10px 0;
}

.info-item {
  display: flex;
  padding: 10px 0;
  border-bottom: 1px solid #eee;
}

.info-item:last-child {
  border-bottom: none;
}

.info-item label {
  width: 80px;
  color: #666;
}

.info-item span {
  flex: 1;
  color: #333;
}
</style>
