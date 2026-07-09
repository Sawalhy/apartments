import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProjectResponseDto } from './dto/project-response.dto';
import { ProjectsService } from './projects.service';

@ApiTags('projects')
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  @ApiOperation({
    summary: 'List all projects',
    description:
      'Returns every project with its apartment count, ordered by name. ' +
      'Backs the project filter on the listing page and the project picker on the create form.',
  })
  @ApiOkResponse({ type: [ProjectResponseDto] })
  listProjects(): Promise<ProjectResponseDto[]> {
    return this.projectsService.findAll();
  }
}
