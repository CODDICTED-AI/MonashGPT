import { generateResponse } from './gptService';
import { taskDistributionPrompt } from '../utils/promptTemplates';
import { DocumentModel } from '../models/Document';
import { parseDocument } from './documentParser';
import * as TaskModel from '../models/Task';
import * as TeamModel from '../models/Team';

export interface DistributedTask {
  order: number;
  content: string;
}

// 分发任务给团队成员
export const distributeTasks = async (
  taskDocumentId: string,
  teamId: string
): Promise<TaskModel.Task[]> => {
  try {
    // 1. 获取任务文档
    const document = await DocumentModel.findById(taskDocumentId);
    if (!document) {
      throw new Error('任务文档不存在');
    }

    // 2. 获取团队成员数量
    const members = await TeamModel.getTeamMembers(teamId);
    const numMembers = members.length;

    if (numMembers === 0) {
      throw new Error('团队没有成员');
    }

    // 3. 解析文档内容
    // TODO: 这里需要从S3下载文件后解析
    // 暂时使用document.metadata中的信息
    const taskContent = document.file_name; // 简化处理，实际应从文档中提取

    // 4. 构建分发提示词
    const prompt = taskDistributionPrompt(taskContent, numMembers);

    // 5. 调用GPT进行任务分发
    const messages = [
      {
        role: 'system' as const,
        content: '你是一个任务分发专家，能够将大型任务公平地分配给团队成员。'
      },
      {
        role: 'user' as const,
        content: prompt
      }
    ];

    const gptResponse = await generateResponse(messages, 0.7);

    // 6. 解析GPT响应
    const tasks = parseGPTResponse(gptResponse);

    // 7. 清除现有任务
    await TaskModel.clearTeamTasks(teamId);

    // 8. 创建新任务
    const taskData = tasks.map((task, index) => ({
      team_id: teamId,
      task_content: task.content,
      task_order: task.order,
      total_tasks: tasks.length
    }));

    const createdTasks = await TaskModel.create(taskData);

    return createdTasks;
  } catch (error) {
    console.error('Distribute tasks error:', error);
    throw error;
  }
};

// 解析GPT返回的JSON数组
const parseGPTResponse = (response: string): DistributedTask[] => {
  try {
    // 尝试解析JSON
    const tasks = JSON.parse(response);
    if (Array.isArray(tasks)) {
      return tasks.map(task => ({
        order: task.order || 0,
        content: task.content || task.taskContent || ''
      }));
    }
  } catch (error) {
    console.error('Parse GPT response error:', error);
  }

  // 如果解析失败，创建默认任务
  return [{
    order: 1,
    content: '无法解析任务分发结果，请重试'
  }];
};

