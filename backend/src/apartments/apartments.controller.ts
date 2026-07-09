import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/errors/error-response.dto';
import {
  ApiPaginatedResponse,
  PaginatedResponseDto,
} from '../common/pagination/pagination.dto';
import { ApartmentImagesService } from './apartment-images.service';
import { ApartmentsService } from './apartments.service';
import {
  ApartmentDetailsDto,
  ApartmentListItemDto,
} from './dto/apartment-response.dto';
import { ConfirmImageUploadsDto } from './dto/confirm-image-uploads.dto';
import { CreateApartmentDto } from './dto/create-apartment.dto';
import { ListApartmentsQueryDto } from './dto/list-apartments-query.dto';
import { RequestImageUploadsResponseDto } from './dto/presigned-upload-response.dto';
import { RequestImageUploadsDto } from './dto/request-image-uploads.dto';

const APARTMENT_ID_PARAM = {
  name: 'id',
  format: 'uuid',
  description: 'Apartment id',
} as const;

@ApiTags('apartments')
@Controller('apartments')
export class ApartmentsController {
  constructor(
    private readonly apartmentsService: ApartmentsService,
    private readonly apartmentImagesService: ApartmentImagesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List apartments',
    description:
      'Paginated listing with optional search (unit name, unit number, or project name), ' +
      'filters (project, bedrooms, price range, status) and sorting.',
  })
  @ApiPaginatedResponse(ApartmentListItemDto)
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Malformed query parameters',
  })
  listApartments(
    @Query() query: ListApartmentsQueryDto,
  ): Promise<PaginatedResponseDto<ApartmentListItemDto>> {
    return this.apartmentsService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get apartment details' })
  @ApiParam(APARTMENT_ID_PARAM)
  @ApiOkResponse({ type: ApartmentDetailsDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  getApartment(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApartmentDetailsDto> {
    return this.apartmentsService.getById(id);
  }

  @Post()
  @ApiOperation({
    summary: 'Add an apartment',
    description:
      'Creates a listing attached to an existing project (projectId) or to a project ' +
      'created/reused by name (projectName). Photos are attached afterwards via the ' +
      'presign + confirm endpoints.',
  })
  @ApiCreatedResponse({ type: ApartmentDetailsDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Validation failed',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'projectId does not exist',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Unit number already exists in the project',
  })
  createApartment(
    @Body() dto: CreateApartmentDto,
  ): Promise<ApartmentDetailsDto> {
    return this.apartmentsService.create(dto);
  }

  @Post(':id/images/presign')
  @ApiOperation({
    summary: 'Request presigned photo uploads',
    description:
      'Issues short-lived S3 POST policies so the browser can upload photos directly ' +
      'to object storage. Size and content-type limits are baked into the signed ' +
      'policy and enforced by the storage layer itself. After uploading, call the ' +
      'confirm endpoint with the returned keys.',
  })
  @ApiParam(APARTMENT_ID_PARAM)
  @ApiCreatedResponse({ type: RequestImageUploadsResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Unsupported type, file too large, or photo limit exceeded',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  requestImageUploads(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RequestImageUploadsDto,
  ): Promise<RequestImageUploadsResponseDto> {
    return this.apartmentImagesService.requestUploads(id, dto);
  }

  @Post(':id/images/confirm')
  @ApiOperation({
    summary: 'Confirm uploaded photos',
    description:
      'Verifies each uploaded object in storage (existence, size, content type) and ' +
      'attaches it to the apartment. Returns the updated apartment details.',
  })
  @ApiParam(APARTMENT_ID_PARAM)
  @ApiCreatedResponse({ type: ApartmentDetailsDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Object missing from storage or violating limits',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Object already confirmed',
  })
  confirmImageUploads(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmImageUploadsDto,
  ): Promise<ApartmentDetailsDto> {
    return this.apartmentImagesService.confirmUploads(id, dto);
  }
}
