import { HttpClient } from '@angular/common/http';
import { Component, Inject, OnInit, Optional } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarHorizontalPosition, MatSnackBarVerticalPosition } from '@angular/material/snack-bar';
import { DialogContentExampleDialog } from "../../../fill-survey/fill-survey.component";
import { environment } from 'src/environments/environment';
import { DatePipe } from '@angular/common';
import { map, startWith } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { ConfirmationDialogService } from 'src/app/confirmation-dialog/confirmation-dialog.service';
import { STEPPER_GLOBAL_OPTIONS } from '@angular/cdk/stepper';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-training-request-form',
  templateUrl: './training-request-form.component.html',
  styleUrls: ['./training-request-form.component.scss'],
  providers: [{
    provide: STEPPER_GLOBAL_OPTIONS, useValue: { showError: true }
  }]
})
export class TrainingRequestFormComponent implements OnInit {
  Training_Request_Forms_A: FormGroup;
  Training_Request_Forms_B: FormGroup;
  AttachmentsForm: FormGroup;
  Training_Request_Forms_C: FormGroup;
  Training_Request_Forms_D: FormGroup;
  Training_Request_Forms_E: FormGroup;
  Training_Request_Forms_I: FormGroup;
  Training_Request_Forms_F: FormGroup;
  Training_Request_Forms_H: FormGroup;
  Training_Request_Forms_G: FormGroup;
  formData: any;
  Keren_Dept_Corporation_Options = {
    QuestionText: '',
    Training_Request_Options: [
      { OptionID: 0, OptionText: '' }
    ]
  };
  Department_Fund_Options = {
    QuestionText: '',
    Training_Request_Options: [
      { OptionID: 0, OptionText: '' }
    ]
  };
  Number_Fund_Options = {
    QuestionText: '',
    Training_Request_Options: [
      { OptionID: 0, OptionText: '' }
    ]
  };
  Central_Fund_Options = {
    QuestionText: '',
    Training_Request_Options: [
      { OptionID: 0, OptionText: '' }
    ]
  };
  Other_Fund_Options = {
    QuestionText: '',
    Training_Request_Options: [
      { OptionID: 0, OptionText: '' }
    ]
  };
  Training_Importantce_Options = {
    QuestionText: '',
    Training_Request_Options: [
      { OptionID: 0, OptionText: '' }
    ]
  };
  Training_Importantce_Options2 = {
    QuestionText: '',
    Training_Request_Options: [
      { OptionID: 0, OptionText: '' }
    ]
  };
  Training_Importantce_Options3 = {
    QuestionText: '',
    Training_Request_Options: [
      { OptionID: 0, OptionText: '' }
    ]
  };
  fundingOptions = [
    {
      key: 'Registration_Funding',
      label: 'מימון רישום',
      options: [
        { key: 'approved', label: 'מאושר' },
        { key: 'partial', label: 'מאושר בגובה תמיכה' },
        { key: 'notApproved', label: 'לא מאושר' },
        { key: 'other', label: 'אחר' }
      ],
      answer: 'Registration_Funding_Answer'
    },
    {
      key: 'Flight_Funding',
      label: 'מימון טיסה',
      options: [
        { key: 'approved', label: 'מאושר' },
        { key: 'partial', label: 'מאושר בגובה תמיכה' },
        { key: 'notApproved', label: 'לא מאושר' },
        { key: 'other', label: 'אחר' }
      ],
      answer: 'Flight_Funding_Answer'
    },
    {
      key: 'Lodging_Funding',
      label: 'מימון לינה',
      options: [
        { key: 'approved', label: 'מאושר' },
        { key: 'partial', label: 'מאושר בגובה תמיכה' },
        { key: 'notApproved', label: 'לא מאושר' },
        { key: 'other', label: 'אחר' }
      ],
      answer: 'Lodging_Funding_Answer'
    }
  ];
  plansList = [];
  employees = [];
  intity_list = [];
  CitiesArray: any[] = [];
  educationList = ["תיכונית", "מקצועית", "תואר ראשון", "תואר שני", "תואר שלישי", "אחר"];
  requested: boolean = false;
  wantsPoster: boolean = false;
  dorit_note_answer: boolean = false;
  horizontalPosition: MatSnackBarHorizontalPosition = "start";
  verticalPosition: MatSnackBarVerticalPosition = "bottom";
  passport: any = localStorage.getItem('ID').toLowerCase();
  user_name: any = localStorage.getItem('loginUserName').toLowerCase();
  filteredOptions: Observable<string[]>;
  Supervisor_Name1 = new FormControl();
  filteredOptions2: Observable<string[]>;
  Supervisor_Name2 = new FormControl();
  filteredOptions3: Observable<string[]>;
  Supervisor_Name3 = new FormControl();
  cityOptions: Observable<string[]>;
  cityControl = new FormControl("", Validators.required);
  citySelectionStrictError = false;
  public isFinalSubmitInProgress = false;
  date_now: any = Date.now();
  keren_dept_checkbox: any;
  number_checkbox: any;
  closed_checkbox: any;
  central_checkbox: any;
  other_checkbox: any;
  minimumDateEnd: Date | null = null;

  constructor(
    private fb: FormBuilder,
    public dialog: MatDialog,
    private http: HttpClient,
    private activatedRoute: ActivatedRoute,
    private datePipe: DatePipe,
    private _snackBar: MatSnackBar,
    private confirmationDialogService: ConfirmationDialogService,
    @Optional() @Inject(MAT_DIALOG_DATA) public form_id: any,
    @Optional() private dialogRef: MatDialogRef<TrainingRequestFormComponent>
  ) {
    if (this.activatedRoute.snapshot.paramMap.get('id') != null) {
      this.form_id = this.activatedRoute.snapshot.paramMap.get('id');
    }
    this.buildFormGroup();
    this.date_now = this.datePipe.transform(this.date_now, 'yyyy-MM-dd');
  }

  ngOnInit(): void {
    if (this.passport && this.form_id == "") {
      this.getPersonDetails();
    }
    // this.getTrainingRequestPlansList();
    this.getPlanningIntityList();
    this.getEmployeesList();
    this.getCityCodes();
    this.cityControl.valueChanges.subscribe((value) => {
      if (typeof value === "string") {
        this.citySelectionStrictError = false;
      }
    });
    this.filteredOptions = this.Supervisor_Name1.valueChanges
      .pipe(
        startWith(''),
        map(value => this._filter(value))
      );
    this.filteredOptions2 = this.Supervisor_Name2.valueChanges
      .pipe(
        startWith(''),
        map(value => this._filter2(value))
      );
    this.filteredOptions3 = this.Supervisor_Name3.valueChanges
      .pipe(
        startWith(''),
        map(value => this._filter3(value))
      );
  }

  check_if_fund_or_health() {
    let health = this.Training_Request_Forms_D.value.Keren_Dept_Corporation?.filter(x => x != null && x !== '');
    let fund = this.Training_Request_Forms_D.value.Number_Fund?.filter(x => x != null && x !== '');
    let closed = this.Training_Request_Forms_D.value.Closed_Fund?.filter(x => x != null && x !== '');
    let central = this.Training_Request_Forms_D.value.Central_Fund?.filter(x => x != null && x !== '');
    let other = this.Training_Request_Forms_D.value.Other_Fund?.filter(x => x != null && x !== '');
    let outsource = this.Training_Request_Forms_D.value.OutSource_Company;
    if ((health?.length == 0 && fund?.length == 0 && closed?.length == 0 && central?.length == 0 && other?.length == 0 && !outsource)
      || (health == undefined && fund == undefined && closed?.length == 0 && central?.length == 0 && other?.length == 0 && outsource == undefined)) this.dorit_note_answer = false;
    else this.dorit_note_answer = true;
    if (health?.length > 0) this.keren_dept_checkbox = true;
    if (fund?.length > 0) this.number_checkbox = true;
    if (closed?.length > 0) this.closed_checkbox = true;
    if (central?.length > 0) this.central_checkbox = true;
    if (other?.length > 0) this.other_checkbox = true;
  }

  private compactFundOptions(values: any): string[] {
    if (!Array.isArray(values)) {
      return [];
    }
    return values
      .filter(x => x != null && x !== '')
      .map(x => String(x));
  }

  fundingSelectOrNot(value, section) {
    if (!value) {
      this.Training_Request_Forms_D.controls[section].setValue([]);
      this.check_if_fund_or_health();
    }
  }

  onSelect(event: any, sectionKey: string, optionKey: string) {
    const control = this.Training_Request_Forms_D.get(sectionKey);

    if (!control) return;

    if (event.checked) {
      control.setValue(optionKey);
    } else if (control.value === optionKey) {
      control.setValue('');
      this.Training_Request_Forms_D.get(sectionKey + '_Answer').setValue('');
    }
  }

  changeCity(event) {
    this.Training_Request_Forms_B.controls["Request_Location"].setValue(event);
    this.citySelectionStrictError = false;
    this.cityControl.setErrors(null);
  }

  validateCitySelection(markTouched: boolean = false): boolean {
    const value = (this.cityControl.value || "").toString().trim();
    const isValid = !!value && (this.CitiesArray.some((option) => option.cityName === value));
    if (!isValid) {
      if (markTouched) {
        this.cityControl.markAsTouched();
      }
      this.citySelectionStrictError = true;
      this.cityControl.setErrors({ invalidCitySelection: true });
      this.Training_Request_Forms_B.controls["Request_Location"].setValue("");
      return false;
    }
    this.citySelectionStrictError = false;
    this.changeCity(value);
    return true;
  }

  IfPosterAttached() {
    if (this.wantsPoster) {
      this.Training_Request_Forms_B.controls['Poster_Attached'].setValidators(Validators.required);
      this.Training_Request_Forms_B.controls['Poster_Attached'].updateValueAndValidity();
    } else {
      this.Training_Request_Forms_B.controls['Poster_Attached'].setValidators(null);
      this.Training_Request_Forms_B.controls['Poster_Attached'].updateValueAndValidity();
    }
  }

  private _filter(value: any): any[] {
    const filterValue1 = typeof value === 'string' ? value : value?.firstname || '';
    if (value && value.id !== undefined) {
      const currentValue = this.Training_Request_Forms_E.controls['Supervisor_Name'].value;
      if (currentValue !== value) {
        this.Training_Request_Forms_E.controls['Supervisor_Name'].setValue(value, { emitEvent: false });
      }
    }
    // Filter based on the provided value
    return this.employees.filter(option => option.firstname?.includes(filterValue1));
  }

  private city_filter(value: string): any[] {
    const filterValue = value.toLowerCase();
    return this.CitiesArray.filter((option) =>
      option.cityName.toLowerCase().includes(filterValue)
    );
  }

  private _filter2(value: any): string[] {
    const filterValue1 = value;
    if (value && value.id !== undefined) {
      const currentValue = this.Training_Request_Forms_F.controls['Supervisor_Name'].value;
      if (currentValue !== value) {
        this.Training_Request_Forms_F.controls['Supervisor_Name'].setValue(value, { emitEvent: false }); // Prevent emitting events
      }
    }
    return this.employees.filter(option => option.firstname.includes(filterValue1));
  }

  private _filter3(value: any): string[] {
    const filterValue2 = value;
    if (value && value.id !== undefined) {
      const currentValue = this.Training_Request_Forms_I.controls['Supervisor_Name'].value;
      if (currentValue !== value) {
        this.Training_Request_Forms_I.controls['Supervisor_Name'].setValue(value, { emitEvent: false }); // Prevent emitting events
      }
    }
    return this.employees.filter(option => option.firstname.includes(filterValue2));
  }

  displayFn(user: any): string {
    if (user) {
      // Display firstname if available, otherwise fallback to id or a placeholder
      return user.firstname ? user.firstname : user.id ? user.id : '';
    }
    return '';
  }

  displayFn2(user: any): string {
    if (user) {
      // Display firstname if available, otherwise fallback to id or a placeholder
      return user.firstname ? user.firstname : user.id ? user.id : '';
    }
    return '';
  }

  displayFn3(user: any): string {
    if (user) {
      // Display firstname if available, otherwise fallback to id or a placeholder
      return user.firstname ? user.firstname : user.id ? user.id : '';
    }
    return '';
  }

  calculateDateEndMinimum() {
    const start = this.Training_Request_Forms_B.get('Date_Start')?.value;

    if (start) {
      const dateStart = new Date(start);

      // Today's date (clear time for accurate comparison)
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // 14 days from today
      const minStartDate = new Date();
      minStartDate.setDate(today.getDate() - 14);

      // Validate: Date_Start must be 14 days ahead
      if (dateStart < minStartDate) {
        // If invalid → clear Date_Start and show error message
        this.Training_Request_Forms_B.get('Date_Start')?.setErrors({ minDate: true });
        this.minimumDateEnd = null;
        return;
      }

      // If valid: set Date_End minimum to Date_Start
      this.minimumDateEnd = dateStart;

      // If Date_End is earlier than Date_Start → clear it
      const currentEnd = this.Training_Request_Forms_B.get('Date_End')?.value;
      if (currentEnd && new Date(currentEnd) < dateStart) {
        this.Training_Request_Forms_B.get('Date_End')?.setValue(null);
      }

    } else {
      this.minimumDateEnd = null;
    }
  }

  buildFormGroup() {
    this.http
      .post(environment.url + "GetTrainingRequestFormDataByID", {
        id: this.form_id,
      })
      .subscribe((Response) => {
        this.formData = Response['d'];
        let Training_Request_Forms_A = this.formData['A'];
        let Training_Request_Forms_B = this.formData['B'];
        let Training_Request_Program_Attach = [];
        try {
          Training_Request_Program_Attach = this.formData['B']['Program_Attached'];
        } catch (err) {
          console.log('no programs attached');
        }
        let Training_Request_Forms_C = this.formData['C'];
        let Training_Request_Forms_D = this.formData['D'];
        let Training_Request_Forms_E = this.formData['E'];
        let Training_Request_Forms_I = this.formData['I'];
        let Training_Request_Forms_F = this.formData['F'];
        let Training_Request_Forms_H = this.formData['H'];
        let Training_Request_Forms_G = this.formData['G'];
        this.Training_Request_Forms_A = this.fb.group({
          Row_ID: new FormControl(Training_Request_Forms_A?.Row_ID, null),
          Title: new FormControl(Training_Request_Forms_A?.Title, Validators.required),
          Family_Name: new FormControl(Training_Request_Forms_A?.Family_Name, Validators.required),
          First_Name: new FormControl(Training_Request_Forms_A?.First_Name, Validators.required),
          Passport_ID: new FormControl(Training_Request_Forms_A?.Passport_ID, [Validators.required, Validators.pattern(/^\d+$/)]),
          Address: new FormControl(Training_Request_Forms_A?.Address, Validators.required),
          Education: new FormControl(Training_Request_Forms_A?.Education, Validators.required),
          Phone_Number: new FormControl(Training_Request_Forms_A?.Phone_Number, [Validators.required, Validators.pattern(/^\d+$/)]),
          FunctionDescription: new FormControl(Training_Request_Forms_A?.FunctionDescription, null),
        });
        this.Training_Request_Forms_B = this.fb.group({
          Request_Name: new FormControl(Training_Request_Forms_B?.Request_Name, Validators.required),
          Request_Type: new FormControl(Training_Request_Forms_B?.Request_Type, Validators.required),
          Request_Location: new FormControl(Training_Request_Forms_B?.Request_Location, Validators.required),
          Planning_Intity: new FormControl(Training_Request_Forms_B?.Planning_Intity, null),
          Planning_Intity_Text: new FormControl(Training_Request_Forms_B?.Planning_Intity_Text, null),
          Date_Start: new FormControl(Training_Request_Forms_B?.Date_Start == undefined ? this.date_now : Training_Request_Forms_B?.Date_Start, Validators.required),
          Date_End: new FormControl(Training_Request_Forms_B?.Date_End, Validators.required),
          Request_Duration: new FormControl(Training_Request_Forms_B?.Request_Duration, [Validators.required, Validators.pattern(/^[0-9]*$/)]),
          Education_Fee: new FormControl({ value: Training_Request_Forms_B?.Education_Fee, disabled: Training_Request_Forms_B?.Training_Out == 'True' }, [Validators.required, Validators.pattern(/^\d+$/)]),
          Poster_Attached: new FormControl(Training_Request_Forms_B?.Poster_Attached, null),
          Absence_Time: new FormControl({ value: Training_Request_Forms_B?.Absence_Time, disabled: this.user_name != 'ttsrefati' ? true : false }, [Validators.pattern(/^\d+$/)]),
          Training_Out: new FormControl(Training_Request_Forms_B?.Training_Out == 'True' ? true : false, null),
          Galilean_Partnership: new FormControl(Training_Request_Forms_B?.Galilean_Partnership == 'True' ? true : false, null),
          Request_Note: new FormControl(Training_Request_Forms_B?.Request_Note, [Validators.required, Validators.maxLength(5000)]),
        });
        this.AttachmentsForm = this.fb.group({
          Training_Request_Program_Attach: this.fb.array([
            this.createFileAttachmentGroup(Training_Request_Program_Attach[0]),
            this.createFileAttachmentGroup(Training_Request_Program_Attach[1])
          ])
        });
        this.Training_Request_Forms_C = this.fb.group({
          Request_Name: new FormControl(Training_Request_Forms_C?.Request_Name == null ? this.date_now : Training_Request_Forms_C?.Request_Name, Validators.required),
          Request_Sign: new FormControl(Training_Request_Forms_C?.Request_Sign === "" ? undefined : Training_Request_Forms_C?.Request_Sign, null),
        });
        this.Training_Request_Forms_D = this.fb.group({
          Hospital_Budget: new FormControl(Training_Request_Forms_D?.Hospital_Budget == 'True' ? true : false, null),
          Galilean_Partnership: new FormControl(Training_Request_Forms_D?.Galilean_Partnership == 'True' ? true : false, null),
          OutSource_Company: new FormControl(Training_Request_Forms_D?.OutSource_Company == 'True' ? true : false, null),
          OutSource_Company_Plan: new FormControl(Training_Request_Forms_D?.OutSource_Company_Plan, null),
          OutSource_Company_Direct: new FormControl(Training_Request_Forms_D?.OutSource_Company_Direct == 'True' ? true : false, null),
          Budget_Amount: new FormControl(Training_Request_Forms_D?.Budget_Amount, [Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
          Keren_Dept_Corporation: new FormControl(this.compactFundOptions(Training_Request_Forms_D?.Keren_Dept_Corporation), null),
          Keren_Dept_Corporation_Description: new FormControl(Training_Request_Forms_D?.Keren_Dept_Corporation_Description, null),
          Number_Fund: new FormControl(this.compactFundOptions(Training_Request_Forms_D?.Number_Fund), null),
          Closed_Fund: new FormControl(this.compactFundOptions(Training_Request_Forms_D?.Closed_Fund), null),
          Central_Fund: new FormControl(this.compactFundOptions(Training_Request_Forms_D?.Central_Fund), null),
          Other_Fund: new FormControl(this.compactFundOptions(Training_Request_Forms_D?.Other_Fund), null),
          Galilean_Partnership_Description: new FormControl(Training_Request_Forms_D?.Galilean_Partnership_Description, null),
          Training_Fund_Answer: new FormControl(Training_Request_Forms_D?.Training_Fund_Answer, null),
          Training_Fund_Answer_To_Descision: new FormControl(Training_Request_Forms_D?.Training_Fund_Answer_To_Descision, null),
          Registration_Funding: new FormControl(Training_Request_Forms_D?.Registration_Funding, null),
          Flight_Funding: new FormControl(Training_Request_Forms_D?.Flight_Funding, null),
          Lodging_Funding: new FormControl(Training_Request_Forms_D?.Lodging_Funding, null),
          Registration_Funding_Answer: new FormControl(Training_Request_Forms_D?.Registration_Funding_Answer, null),
          Flight_Funding_Answer: new FormControl(Training_Request_Forms_D?.Flight_Funding_Answer, null),
          Lodging_Funding_Answer: new FormControl(Training_Request_Forms_D?.Lodging_Funding_Answer, null),
        });
        this.Training_Request_Forms_E = this.fb.group({
          Training_Importantce: new FormControl(Training_Request_Forms_E?.Training_Importantce, this.passport == Training_Request_Forms_E?.Passport_ID ? null : Validators.required),
          Recommendations: new FormControl(Training_Request_Forms_E?.Recommendations, this.passport == Training_Request_Forms_E?.Passport_ID ? null : [Validators.required, Validators.maxLength(300)]),
          Opinion_Date: new FormControl(Training_Request_Forms_E?.Opinion_Date, this.passport == Training_Request_Forms_E?.Passport_ID ? null : Validators.required),
          Supervisor_Name: new FormControl(Training_Request_Forms_E?.Supervisor_Name, null),
          Supervisor_Sign: new FormControl(Training_Request_Forms_E?.Supervisor_Sign, null),
          Sent_To_Manager: new FormControl(Training_Request_Forms_E?.Sent_To_Manager, null),
          Approved: new FormControl(Training_Request_Forms_E?.Approved, this.passport == Training_Request_Forms_E?.Passport_ID ? null : Validators.required),
        });
        this.Training_Request_Forms_I = this.fb.group({
          Training_Importantce: new FormControl(Training_Request_Forms_I?.Training_Importantce, null),
          Recommendations: new FormControl(Training_Request_Forms_I?.Recommendations, null),
          Opinion_Date: new FormControl(Training_Request_Forms_I?.Opinion_Date, null),
          Supervisor_Name: new FormControl(Training_Request_Forms_I?.Supervisor_Name, null),
          Supervisor_Sign: new FormControl(Training_Request_Forms_I?.Supervisor_Sign, null),
          Sent_To_Manager: new FormControl(Training_Request_Forms_I?.Sent_To_Manager, null),
          Approved: new FormControl(Training_Request_Forms_I?.Approved, null),
        });
        this.Training_Request_Forms_F = this.fb.group({
          Training_Importantce: new FormControl(Training_Request_Forms_F?.Training_Importantce, this.passport == Training_Request_Forms_E?.Passport_ID ? null : Validators.required),
          Recommendations: new FormControl(Training_Request_Forms_F?.Recommendations, this.passport == Training_Request_Forms_F?.Passport_ID ? null : [Validators.required, Validators.maxLength(300)]),
          Opinion_Date: new FormControl(Training_Request_Forms_F?.Opinion_Date, this.passport == Training_Request_Forms_E?.Passport_ID ? null : Validators.required),
          Supervisor_Name: new FormControl(Training_Request_Forms_F?.Supervisor_Name, null),
          Supervisor_Sign: new FormControl(Training_Request_Forms_F?.Supervisor_Sign, null),
          Approved: new FormControl(Training_Request_Forms_F?.Approved, this.passport == Training_Request_Forms_F?.Passport_ID ? null : Validators.required),
        });
        this.Training_Request_Forms_H = this.fb.group({
          Opinion_Date: new FormControl(Training_Request_Forms_H?.Opinion_Date == null || Training_Request_Forms_H?.Opinion_Date == '' ? this.date_now : Training_Request_Forms_H?.Opinion_Date, null),
          Training_Type: new FormControl(Training_Request_Forms_H?.Training_Type, null),
          Approved: new FormControl(Training_Request_Forms_H?.Approved, null),
          Transportaion: new FormControl(Training_Request_Forms_H?.Transportaion == 'True' ? true : false, null),
          Approved_Percent: new FormControl(Training_Request_Forms_H?.Approved_Percent,
            [
              Validators.pattern(/^\d+(\.\d+)?$/),
              Validators.max(100)
            ]
          ),
          Approved_Percent_Out_Of: new FormControl(Training_Request_Forms_B?.Education_Fee == '' ? Training_Request_Forms_H?.Approved_Percent_Out_Of : Training_Request_Forms_B?.Education_Fee, null),
          Approved_Total: new FormControl(this.calculateApprovedTotalSeed(Training_Request_Forms_H), [Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
          Approved_Absence_Time: new FormControl(Training_Request_Forms_H?.Approved_Absence_Time, null),
          Code_Type: new FormControl(Training_Request_Forms_H?.Code_Type, null),
          Recommendations: new FormControl(Training_Request_Forms_H?.Recommendations, null),
          Cancel_Request: new FormControl(Training_Request_Forms_H?.Cancel_Request == 'True' ? true : false, null),
          Cancel_Reason: new FormControl(Training_Request_Forms_H?.Cancel_Reason, null),
          Cancel_Date: new FormControl(
            Training_Request_Forms_H?.Cancel_Date == null || Training_Request_Forms_H?.Cancel_Date === '' ? null : Training_Request_Forms_H?.Cancel_Date,
            null
          )
        });
        // this.Training_Request_Forms_H.get("Cancel_Request")?.valueChanges.subscribe((isCancelled) => {
        //   const reasonControl = this.Training_Request_Forms_H.get("Cancel_Reason");
        //   const dateControl = this.Training_Request_Forms_H.get("Cancel_Date");
        //   if (isCancelled) {
        //     reasonControl?.setValidators([Validators.required, Validators.maxLength(300)]);
        //     dateControl?.setValidators([Validators.required]);
        //   } else {
        //     reasonControl?.setValidators(null);
        //     reasonControl?.setValue("");
        //     dateControl?.setValidators(null);
        //     dateControl?.setValue(null);
        //   }
        //   reasonControl?.updateValueAndValidity();
        //   dateControl?.updateValueAndValidity();
        // });
        // {
        //   const initCancel = this.Training_Request_Forms_H.get("Cancel_Request")?.value;
        //   if (initCancel) {
        //     this.Training_Request_Forms_H.get("Cancel_Reason")?.setValidators([Validators.required, Validators.maxLength(300)]);
        //     this.Training_Request_Forms_H.get("Cancel_Date")?.setValidators([Validators.required]);
        //     this.Training_Request_Forms_H.get("Cancel_Reason")?.updateValueAndValidity({ emitEvent: false });
        //     this.Training_Request_Forms_H.get("Cancel_Date")?.updateValueAndValidity({ emitEvent: false });
        //   }
        // }
        this.Training_Request_Forms_G = this.fb.group({
          Standart_Level: new FormControl(Training_Request_Forms_G?.Standart_Level, null),
          Sector: new FormControl(Training_Request_Forms_G?.Sector, null),
          Department: new FormControl(Training_Request_Forms_G?.Department, null),
          Work_Start_Date: new FormControl(Training_Request_Forms_G?.Work_Start_Date, null),
          Standart_Job_Type: new FormControl(Training_Request_Forms_G?.Standart_Job_Type, [
            Validators.pattern(/^[0-9]*$/),
            Validators.max(100)
          ]),
          Work_Place: new FormControl({ value: Training_Request_Forms_G?.Work_Place.trim(), disabled: true }, null),
        });
        if (this.passport == Training_Request_Forms_A?.Passport_ID && this.passport != '025447285' && this.passport != '055382618' && this.passport != '056045834') this.requested = true;
        this.check_if_fund_or_health();
        this.cityControl.setValue(Training_Request_Forms_B?.Request_Location);
        this.Training_Out_Check(false);
        if (Training_Request_Forms_B?.Poster_Attached != undefined && Training_Request_Forms_B?.Poster_Attached != "") this.wantsPoster = true;
        else this.wantsPoster = false;
        this.calculateDateEndMinimum();
        this.getAllTrainingRequestQuestionsList();
        // Subscribe to changes in Date_End to calculate duration
        // this.Training_Request_Forms_B.get('Date_End').valueChanges.subscribe(() => {
        //   this.calculateRequestDuration();
        // });

        // this.Training_Request_Forms_B.get('Date_Start').valueChanges.subscribe(() => {
        //   this.calculateRequestDuration();
        // });
        this.watchApprovedPercentInputs();
      });
  }

  private calculateApprovedTotalSeed(formH: any): number {
    const percent = Number(formH?.Approved_Percent);
    const outOf = Number(formH?.Approved_Percent_Out_Of);
    if (!isFinite(percent) || !isFinite(outOf) || outOf <= 0 || percent < 0) {
      return 0;
    }
    return Number(((percent * outOf) / 100).toFixed(2));
  }

  private watchApprovedPercentInputs(): void {
    this.Training_Request_Forms_H.get("Approved_Total")?.valueChanges.subscribe(() => {
      this.recalculateApprovedPercent();
    });
    this.Training_Request_Forms_H.get("Approved_Percent")?.valueChanges.subscribe(() => {
      this.recalculateApprovedTotal();
    });
    this.Training_Request_Forms_H.get("Approved_Percent_Out_Of")?.valueChanges.subscribe(() => {
      this.recalculateApprovedTotal();
    });
  }

  private recalculateApprovedTotal(): void {
    const percent = Number(this.Training_Request_Forms_H.get("Approved_Percent")?.value);
    const outOf = Number(this.Training_Request_Forms_H.get("Approved_Percent_Out_Of")?.value);
    if (!isFinite(percent) || !isFinite(outOf) || outOf <= 0 || percent < 0) {
      this.Training_Request_Forms_H.get("Approved_Total")?.setValue(0, { emitEvent: false });
      return;
    }
    const nextValue = Number(((percent * outOf) / 100).toFixed(2));
    this.Training_Request_Forms_H.get("Approved_Total")?.setValue(nextValue, { emitEvent: false });
  }

  private recalculateApprovedPercent(): void {
    const total = Number(this.Training_Request_Forms_H.get("Approved_Total")?.value);
    const outOf = Number(this.Training_Request_Forms_H.get("Approved_Percent_Out_Of")?.value);
    if (!isFinite(total) || !isFinite(outOf) || outOf <= 0 || total < 0) {
      this.Training_Request_Forms_H.get("Approved_Percent")?.setValue(0, { emitEvent: false });
      return;
    }
    const nextValue = Math.min(100, Math.max(0, Number(((total / outOf) * 100).toFixed(2))));
    this.Training_Request_Forms_H.get("Approved_Percent")?.setValue(nextValue, { emitEvent: false });
  }

  private ensureOpinionDateDefault(): void {
    const currentValue = this.Training_Request_Forms_H.get("Opinion_Date")?.value;
    if (!currentValue) {
      this.Training_Request_Forms_H.get("Opinion_Date")?.setValue(this.date_now);
    }
    this.Training_Request_Forms_H.controls["Opinion_Date"].setValue(
      this.datePipe.transform(this.Training_Request_Forms_H.controls["Opinion_Date"].value, "yyyy-MM-dd")
    );
  }

  createFileAttachmentGroup(fileData: any) {
    if (fileData == undefined) return;
    return this.fb.group({
      Row_ID: new FormControl(fileData?.Row_ID || null),
      Program_String: new FormControl(fileData?.Program_String || null),
      Size: new FormControl(fileData?.Size || null),
      status: new FormControl(fileData?.status || null),
      Training_Request_Forms_A_IDFK: new FormControl(fileData?.Training_Request_Forms_A_IDFK || null),
      Update_Date: new FormControl(fileData?.Update_Date || null),
      FileObject: new FormControl(null) // actual File upload (binary)
    });
  }

  get Training_Request_Program_Attach_FA(): FormArray {
    return this.AttachmentsForm.get('Training_Request_Program_Attach').value as FormArray;
  }

  ApprovedStatusChanged(manager) {
    // direct manager
    if (manager == 0) {
      this.Training_Request_Forms_E.controls['Supervisor_Sign'].setValidators(Validators.required);
      this.Training_Request_Forms_E.controls['Supervisor_Sign'].updateValueAndValidity();
    }
    // indirect manager
    else {
      this.Training_Request_Forms_F.controls['Supervisor_Sign'].setValidators(Validators.required);
      this.Training_Request_Forms_F.controls['Supervisor_Sign'].updateValueAndValidity();
    }
  }

  calculateRequestDuration() {
    const startDate = this.Training_Request_Forms_B.get('Date_Start').value;
    const endDate = this.Training_Request_Forms_B.get('Date_End').value;

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      const durationMillis = end.getTime() - start.getTime(); // Difference in milliseconds

      // Calculate duration in days, hours, minutes, etc. as needed
      const durationDays = Math.ceil(durationMillis / (1000 * 60 * 60 * 24)); // Example: Duration in days

      this.Training_Request_Forms_B.get('Request_Duration').setValue(durationDays + 1); // Set the calculated duration
    } else {
      this.Training_Request_Forms_B.get('Request_Duration').setValue(null); // Clear if dates are invalid
    }
  }

  async onFileSelect(event: any, index: number) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      const maxSize = 10 * 1024 * 1024; // 1MB (1,024,000 bytes)
      if (file.size > maxSize) {
        alert("הקובץ גדול מדי! יש להעלות קובץ עד 10MB.");
        input.value = "";
        return;
      }

      const reader = new FileReader();
      // Convert file to Base64 string
      reader.onload = () => {
        const base64String = reader.result as string;
        const group = this.AttachmentsForm.get('Training_Request_Program_Attach')['controls'][index]
        // this.Training_Request_Forms_B.get('Program_Attached')?.setValue(base64String);
        group.patchValue({
          FileObject: file,
          Program_String: base64String,
          Size: file.size,
          Update_Date: new Date()
        });
      };
      reader.readAsDataURL(file);
    }
  }

  // onFileSelect(event: any, index: number) {
  //   const file = event.target.files[0];
  //   if (!file) return;

  //   const group = this.Training_Request_Forms_B.get('Training_Request_Program_Attach')['controls'][index];

  //   group.patchValue({
  //     FileObject: file,
  //     Program_String: file.name,
  //     Size: file.size,
  //     Update_Date: new Date()
  //   });
  // }

  onFileSelectedPoster(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      const maxSize = 2 * 1024 * 1024; // 1MB (1,024,000 bytes)
      if (file.size > maxSize) {
        alert("הקובץ גדול מדי! יש להעלות קובץ עד 2MB.");
        input.value = ""; // Clear file input
        return;
      }

      const reader = new FileReader();
      // Convert file to Base64 string
      reader.onload = () => {
        const base64String = reader.result as string;
        this.Training_Request_Forms_B.get('Poster_Attached')?.setValue(base64String);
      };
      reader.readAsDataURL(file);
    }
  }

  onFileSelected2(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      const maxSize = 1 * 1024 * 1024; // 1MB (1,024,000 bytes)
      if (file.size > maxSize) {
        alert("הקובץ גדול מדי! יש להעלות קובץ עד 1MB.");
        input.value = ""; // Clear file input
        return;
      }

      const reader = new FileReader();
      // Convert file to Base64 string
      reader.onload = () => {
        const base64String = reader.result as string;
        this.Training_Request_Forms_D.get('OutSource_Company_Plan')?.setValue(base64String);
      };
      reader.readAsDataURL(file);
    }
  }

  openFile(base64String: string): void {
    try {
      // Extract MIME type & Base64 content
      const matches = base64String.match(/^data:(.*);base64,(.*)$/);
      const mimeType = matches ? matches[1] : 'application/pdf';
      const base64Content = matches ? matches[2] : base64String;

      // Convert Base64 to binary
      const byteCharacters = atob(base64Content);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);

      // Create Blob and object URL
      const blob = new Blob([byteArray], { type: mimeType });
      const fileURL = URL.createObjectURL(blob);

      // Open in a new tab
      window.open(fileURL, '_blank');

      // Release memory after a short delay
      setTimeout(() => URL.revokeObjectURL(fileURL), 5000);
    } catch (error) {
      console.error('Failed to open file:', error);
    }
  }

  file_in_new_window_base64_prog(id) {
    const base64String = this.AttachmentsForm.get('Training_Request_Program_Attach')?.value.at(id).Program_String;
    if (base64String) {
      this.openFile(base64String);
    } else {
      console.error('No file available to open');
    }
  }

  file_in_new_window_base64() {
    const base64String = this.AttachmentsForm.get('Program_Attached')?.value;
    if (base64String) {
      this.openFile(base64String);
    } else {
      console.error('No file available to open');
    }
  }

  file_in_new_window_base64_Poster() {
    const base64String = this.Training_Request_Forms_B.get('Poster_Attached')?.value;
    if (base64String) {
      this.openFile(base64String);
    } else {
      console.error('No file available to open');
    }
  }

  file_in_new_window_base642() {
    const base64String = this.Training_Request_Forms_D.get('OutSource_Company_Plan')?.value;
    if (base64String) {
      this.openFile(base64String);
    } else {
      console.error('No file available to open');
    }
  }

  changeToAccountantApprove() {
    if (this.Training_Request_Forms_H.controls['Approved'].value == 'מאושר התחייבות חשב') {
      this.Training_Request_Forms_H.controls['Approved_Percent'].setValue('100');
      this.Training_Request_Forms_H.controls['Approved_Total'].setValue(this.Training_Request_Forms_H.controls['Approved_Percent_Out_Of'].value || 0);
    } else {
      this.Training_Request_Forms_H.controls['Approved_Percent'].setValue('');
    }
  }

  addRecommendations(type) {
    // if(type == 'transportation'){
    //   this.Training_Request_Forms_H.controls['Recommendations'].setValue(this.Training_Request_Forms_H.value.Recommendations + '');
    // }
  }

  getCityCodes() {
    this.CitiesArray = [];
    this.http
      .post(
        environment.url + "GetCityCodes",
        {}
      )
      .subscribe((Response) => {
        Response["d"].forEach((element) => {
          this.CitiesArray.push({
            cityName: element.cityName
          });
        });
        this.cityOptions = this.cityControl.valueChanges.pipe(
          startWith(""),
          map((value) => (typeof value === "string" ? value : value.name)),
          map((name) =>
            name ? this.city_filter(name) : this.CitiesArray.slice()
          )
        );
      });
  }

  getCountryCodes() {
    this.CitiesArray = [];
    this.http
      .post(
        environment.url + "GetCountryCodes",
        {}
      )
      .subscribe((Response) => {
        Response["d"].forEach((element) => {
          this.CitiesArray.push({
            cityName: element.cityName
          });
        });
        this.cityOptions = this.cityControl.valueChanges.pipe(
          startWith(""),
          map((value) => (typeof value === "string" ? value : value.name)),
          map((name) =>
            name ? this.city_filter(name) : this.CitiesArray.slice()
          )
        );
      });
  }

  checkPlanAvailability() {
    let date_today: any = new Date();
    date_today = this.datePipe.transform(date_today, 'yyyy-MM-dd');
    // Calculate the difference in days (avoiding date string manipulation)
    const differenceInDays = Math.floor((Date.parse(date_today) - Date.parse(this.plansList[0].Plan_Date)) / (1000 * 60 * 60 * 24));

    if (differenceInDays > -14) {
      alert("הבקשה שלך תעלה בעוד שתי ועדות בכפוף להתייחסות מנהלים\nמועד הועדה הקרוב מתקיים בתאריך: " + this.plansList[0].Plan_Date + "");
    }
  }

  Training_Out_Check(clearSelection: boolean = true) {
    if (this.Training_Request_Forms_B.controls['Training_Out'].value) {
      this.getCountryCodes();
      if (clearSelection) {
        this.cityControl.setValue("");
        this.Training_Request_Forms_B.controls["Request_Location"].setValue("");
        this.citySelectionStrictError = false;
      }

      this.Training_Request_Forms_B.controls['Education_Fee'].setValue(0);
      // this.cityOptions = this.cityControl.valueChanges.pipe(
      //   startWith(""),
      //   map((value) => (typeof value === "string" ? value : value.name)),
      //   map((name) =>
      //     name ? this.city_filter(name) : this.CitiesArray.slice()
      //   )
      // );
    }
    else {
      this.Training_Request_Forms_B.controls['Education_Fee'].enable();
      this.getCityCodes();
      if (clearSelection) {
        this.cityControl.setValue("");
        this.Training_Request_Forms_B.controls["Request_Location"].setValue("");
        this.citySelectionStrictError = false;
      }
    }
  }

  Galilean_Partnership_Check() {
  }

  getEmployeesList() {
    this.http
      .post(environment.url + "GetUsersForInquiries", {
      })
      .subscribe((Response) => {
        let all_users_filter = Response["d"];
        all_users_filter.forEach(element => {
          this.employees.push({
            firstname: element.firstname + " " + element.lastname,
            id: element.id,
            email: element.email,
            doc: element.DocLicence,
            derug: element.derug,
            ADUserName: element.ADUserName.toLowerCase()
          });
        });
        setTimeout(() => {
          this.Supervisor_Name1.setValue(this.employees.filter(t => t.id === this.formData['E']?.Supervisor_Name?.id)[0]);
          this.Supervisor_Name2.setValue(this.employees.filter(t => t.id === this.formData['F']?.Supervisor_Name?.id)[0]);
          this.Supervisor_Name3.setValue(this.employees.filter(t => t.id === this.formData['I']?.Supervisor_Name?.id)[0]);
          if (this.Supervisor_Name1.value?.id != this.passport) {
            this.Training_Request_Forms_E.controls['Training_Importantce'].disable();
            this.Training_Request_Forms_E.controls['Approved'].disable();
            this.Training_Request_Forms_E.controls['Recommendations'].disable();
            this.Training_Request_Forms_E.controls['Opinion_Date'].disable();
            this.Supervisor_Name1.disable();
          }
          if (this.Supervisor_Name2.value?.id != this.passport) {
            this.Training_Request_Forms_F.controls['Training_Importantce'].disable();
            this.Training_Request_Forms_F.controls['Approved'].disable();
            this.Training_Request_Forms_F.controls['Recommendations'].disable();
            this.Training_Request_Forms_F.controls['Opinion_Date'].disable();
            this.Supervisor_Name2.disable();
          }
          if (this.Supervisor_Name1.value?.id != this.passport && this.Supervisor_Name3.value?.id != this.passport && this.Supervisor_Name3.value?.id != null) {
            this.Training_Request_Forms_I.controls['Training_Importantce'].disable();
            this.Training_Request_Forms_I.controls['Approved'].disable();
            this.Training_Request_Forms_I.controls['Recommendations'].disable();
            this.Training_Request_Forms_I.controls['Opinion_Date'].disable();
            this.Supervisor_Name3.disable();
          }
        }, 1500);
      });
  }

  // Get the FormArray for convenience
  get Keren_Dept_CorporationArray() {
    return this.Training_Request_Forms_D.get('Keren_Dept_Corporation') as FormArray;
  }
  // Get the FormArray for convenience
  get Number_FundArray() {
    return this.Training_Request_Forms_D.get('Number_Fund') as FormArray;
  }
  // Get the FormArray for convenience
  get Closed_FundArray() {
    return this.Training_Request_Forms_D.get('Closed_Fund') as FormArray;
  }
  // Get the FormArray for convenience
  get Central_FundArray() {
    return this.Training_Request_Forms_D.get('Central_Fund') as FormArray;
  }
  // Get the FormArray for convenience
  get Other_FundArray() {
    return this.Training_Request_Forms_D.get('Other_Fund') as FormArray;
  }

  // Handle close button
  onClose() {
    if (this.isFinalSubmitInProgress) {
      return;
    }
    this.dialogRef.close();
  }

  signForm(section, type) {
    const dialogRef = this.dialog
      .open(DialogContentExampleDialog, {
        data: { sign: "" },
      })
      .afterClosed()
      .subscribe((data) => {
        //to show the sign in the template
        switch (section) {
          case 3:
            if (data.sign == "data:image/png;base64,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MACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECDwoOYBoxwL39cAAAAASUVORK5CYII=") {
              this.Training_Request_Forms_C.controls[type].setValue(undefined);
              return;
            }
            this.Training_Request_Forms_C.controls[type].setValue(data.sign);
            break;
          case 5:
            if (data.sign == "data:image/png;base64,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MACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECDwoOYBoxwL39cAAAAASUVORK5CYII=") {
              this.Training_Request_Forms_E.controls[type].setValue(undefined);
              return;
            }
            this.Supervisor_Name2.setValidators(Validators.required);
            this.Supervisor_Name2.updateValueAndValidity();
            if (this.Training_Request_Forms_F.value.Supervisor_Name.id == "")

              this.Training_Request_Forms_F.controls['Supervisor_Name'].setValidators(Validators.required);
            this.Training_Request_Forms_F.controls['Supervisor_Name'].updateValueAndValidity();
            this.Training_Request_Forms_E.controls[type].setValue(data.sign);
            break;
          case 7:
            if (data.sign == "data:image/png;base64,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MACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECDwoOYBoxwL39cAAAAASUVORK5CYII=") {
              this.Training_Request_Forms_I.controls[type].setValue(undefined);
              return;
            }
            // this.Supervisor_Name2.setValidators(Validators.required);
            // this.Supervisor_Name2.updateValueAndValidity();
            // if (this.Training_Request_Forms_F.value.Supervisor_Name.id == "")

            //   this.Training_Request_Forms_F.controls['Supervisor_Name'].setValidators(Validators.required);
            // this.Training_Request_Forms_F.controls['Supervisor_Name'].updateValueAndValidity();
            this.Training_Request_Forms_I.controls[type].setValue(data.sign);
            break;
          case 6:
            if (data.sign == "data:image/png;base64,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MACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECBgAPgBAgQIECAQFDAAgqWLTIAAAQIEDAA/QIAAAQIEggIGQLB0kQkQIECAgAHgBwgQIECAQFDAAAiWLjIBAgQIEDAA/AABAgQIEAgKGADB0kUmQIAAAQIGgB8gQIAAAQJBAQMgWLrIBAgQIEDAAPADBAgQIEAgKGAABEsXmQABAgQIGAB+gAABAgQIBAUMgGDpIhMgQIAAAQPADxAgQIAAgaCAARAsXWQCBAgQIGAA+AECBAgQIBAUMACCpYtMgAABAgQMAD9AgAABAgSCAgZAsHSRCRAgQICAAeAHCBAgQIBAUMAACJYuMgECBAgQMAD8AAECBAgQCAoYAMHSRSZAgAABAgaAHyBAgAABAkEBAyBYusgECBAgQMAA8AMECBAgQCAoYAAESxeZAAECBAgYAH6AAAECBAgEBQyAYOkiEyBAgAABA8APECBAgACBoIABECxdZAIECBAgYAD4AQIECBAgEBQwAIKli0yAAAECBAwAP0CAAAECBIICBkCwdJEJECBAgIAB4AcIECBAgEBQwAAIli4yAQIECBAwAPwAAQIECBAIChgAwdJFJkCAAAECBoAfIECAAAECQQEDIFi6yAQIECBAwADwAwQIECBAIChgAARLF5kAAQIECBgAfoAAAQIECAQFDIBg6SITIECAAAEDwA8QIECAAIGggAEQLF1kAgQIECDwoOYBoxwL39cAAAAASUVORK5CYII=") {
              this.Training_Request_Forms_F.controls[type].setValue(undefined);
              return;
            }
            this.Training_Request_Forms_F.controls[type].setValue(data.sign);
            break;
        }
      });
  }

  openSnackBar(message) {
    this._snackBar.open(message, "X", {
      duration: 3000,
      horizontalPosition: this.horizontalPosition,
      verticalPosition: this.verticalPosition,
    });
  }

  getTrainingRequestPlansList() {
    this.http
      .post(environment.url + "GetTrainingRequestPlansList", {})
      .subscribe((Response) => {
        this.plansList = Response["d"];
      });
  }

  getPlanningIntityList() {
    this.http
      .post(environment.url + "GetPlanningIntityList", {})
      .subscribe((Response) => {
        this.intity_list = Response["d"];
      });
  }

  getAllTrainingRequestQuestionsList() {
    this.http
      .post(environment.url + "GetAllTrainingRequestQuestionsList", {})
      .subscribe((Response) => {
        const list = Response['d'] || [];
        const q1 = list.find(x => String(x.QuestionID) === '1');
        const cloneFundOptions = () => ({
          QuestionID: q1?.QuestionID,
          QuestionText: q1?.QuestionText,
          Training_Request_Options: (q1?.Training_Request_Options || []).map(o => ({
            OptionID: o.OptionID != null ? String(o.OptionID) : o.OptionID,
            QuestionID: o.QuestionID,
            OptionText: o.OptionText
          }))
        });

        // All funding multi-selects share Question 1 option texts; clone so slice doesn't mutate siblings.
        this.Keren_Dept_Corporation_Options = cloneFundOptions();
        this.Number_Fund_Options = cloneFundOptions();
        this.Department_Fund_Options = cloneFundOptions();
        this.Central_Fund_Options = cloneFundOptions();
        this.Other_Fund_Options = cloneFundOptions();

        if (this.Training_Request_Forms_G?.value?.Work_Place === 'עובד מדינה') {
          this.Keren_Dept_Corporation_Options.Training_Request_Options =
            this.Keren_Dept_Corporation_Options.Training_Request_Options.slice(0, 3);
        }

        this.Training_Importantce_Options = list.find(x => String(x.QuestionID) === '3') || this.Training_Importantce_Options;
        this.Training_Importantce_Options2 = list.find(x => String(x.QuestionID) === '4') || this.Training_Importantce_Options2;
        this.Training_Importantce_Options3 = list.find(x => String(x.QuestionID) === '5') || this.Training_Importantce_Options3;

        // Re-apply compact values + checkboxes after options exist so mat-select can match.
        if (this.Training_Request_Forms_D) {
          this.Training_Request_Forms_D.patchValue({
            Keren_Dept_Corporation: this.compactFundOptions(this.Training_Request_Forms_D.value.Keren_Dept_Corporation),
            Number_Fund: this.compactFundOptions(this.Training_Request_Forms_D.value.Number_Fund),
            Closed_Fund: this.compactFundOptions(this.Training_Request_Forms_D.value.Closed_Fund),
            Central_Fund: this.compactFundOptions(this.Training_Request_Forms_D.value.Central_Fund),
            Other_Fund: this.compactFundOptions(this.Training_Request_Forms_D.value.Other_Fund)
          }, { emitEvent: false });
          this.check_if_fund_or_health();
        }
      });
  }

  compareFn(optionValue: any, selectedValue: any): boolean {
    return String(optionValue) === String(selectedValue);
  }

  compareFn2(optionValue: any, selectedValue: any): boolean {
    return optionValue === selectedValue;
  }

  compareFn3(optionValue: any, selectedValue: any): boolean {
    return optionValue === selectedValue;
  }

  compareFn4(optionValue: any, selectedValue: any): boolean {
    return optionValue === selectedValue;
  }

  getPersonDetails() {
    let id = "000000000";
    if (this.Training_Request_Forms_A != undefined) {
      id = this.Training_Request_Forms_A.value.Passport_ID;
    } else {
      this.requested = true;
    }
    this.http
      .post(environment.url + "GetEmployeesToUpdateByID", {
        _empId: id
      })
      .subscribe((Response) => {
        let patient = Response['d'][0];
        if (patient == undefined) return;
        else if (patient.EmployeeID != null) {
          if (this.passport == patient.EmployeeID && this.passport != '025447285' && this.passport != '055382618' && this.passport != '056045834') this.requested = true;
          this.Training_Request_Forms_A.controls['Passport_ID'].setValue(patient.EmployeeID);
          this.Training_Request_Forms_A.controls['Family_Name'].setValue(patient.LastName);
          this.Training_Request_Forms_A.controls['First_Name'].setValue(patient.FirstName);
          this.Training_Request_Forms_A.controls['Address'].setValue(patient.CityName);
          this.Training_Request_Forms_A.controls['Phone_Number'].setValue(patient.CellNumber);
          this.Training_Request_Forms_A.controls['Title'].setValue(patient.JobTitleID);
          this.Training_Request_Forms_G.controls['Work_Start_Date'].setValue(patient.StartWorkDate);
          this.Training_Request_Forms_G.controls['Standart_Job_Type'].setValue(patient.StandartJobType);
          this.Training_Request_Forms_G.controls['Work_Place'].setValue(patient.WorkPlaceDescription.trim());
          this.Training_Request_Forms_G.controls['Sector'].setValue(patient.EmployeeSektorBlossomDescription);
          this.Training_Request_Forms_G.controls['Department'].setValue(patient.DepartnentDescripton);
          this.Training_Request_Forms_G.controls['Standart_Level'].setValue(patient.RankDescription);
          this.Training_Request_Forms_A.controls['FunctionDescription'].setValue(patient.FunctionDescription);
          this.Supervisor_Name1.setValue(this.employees.filter(t => t.id === patient.ManagerID1?.id)[0]);
          this.Supervisor_Name2.setValue(this.employees.filter(t => t.id === patient.ManagerID2?.id)[0]);
          this.Supervisor_Name3.setValue(this.employees.filter(t => t.id === patient.ManagerID3?.id)[0]);
          this.Training_Request_Forms_E.controls['Supervisor_Name'].setValue(this.Supervisor_Name1.value);
          this.Training_Request_Forms_F.controls['Supervisor_Name'].setValue(this.Supervisor_Name2.value);
          this.Training_Request_Forms_I.controls['Supervisor_Name'].setValue(this.Supervisor_Name3.value);
          if (this.Supervisor_Name1.value?.id != this.passport) {
            this.Training_Request_Forms_E.controls['Training_Importantce'].disable();
            // this.Training_Request_Forms_E.controls['Approved'].disable();
            this.Training_Request_Forms_E.controls['Recommendations'].disable();
            this.Training_Request_Forms_E.controls['Opinion_Date'].disable();
          }
          if (this.Supervisor_Name2.value?.id != this.passport) {
            this.Training_Request_Forms_F.controls['Training_Importantce'].disable();
            // this.Training_Request_Forms_F.controls['Approved'].disable();
            this.Training_Request_Forms_F.controls['Recommendations'].disable();
            this.Training_Request_Forms_F.controls['Opinion_Date'].disable();
          }
          if (this.Supervisor_Name3.value?.id != this.passport) {
            this.Training_Request_Forms_I.controls['Training_Importantce'].disable();
            // this.Training_Request_Forms_F.controls['Approved'].disable();
            this.Training_Request_Forms_I.controls['Recommendations'].disable();
            this.Training_Request_Forms_I.controls['Opinion_Date'].disable();
          }
        }
      });
  }

  onSubmit(final, skipFinalConfirm: boolean = false) {
    if (this.isFinalSubmitInProgress && !(final == 1 && skipFinalConfirm)) {
      return;
    }
    if (final == 1 && !skipFinalConfirm) {
      if (this.isFinalSubmitInProgress) {
        return;
      }
      this.confirmationDialogService
        .confirm("נא לאשר..", "לשמור ולשלוח ...? ")
        .then((confirmed) => {
          if (confirmed) {
            this.isFinalSubmitInProgress = true;
            this.onSubmit(1, true);
          }
        })
        .catch(() => null);
      return;
    }

    if (this.Training_Request_Forms_A.valid && this.Training_Request_Forms_B.valid && this.Training_Request_Forms_C.valid
      && this.Training_Request_Forms_D.valid && this.Training_Request_Forms_E.valid && this.Training_Request_Forms_F.valid
      && this.Training_Request_Forms_G.valid && this.Training_Request_Forms_H.valid) {
      if (!this.validateCitySelection(true)) {
        this.openSnackBar('יש לבחור עיר/מדינה מהרשימה בלבד');
        this.isFinalSubmitInProgress = false;
        return;
      }
      if (this.Supervisor_Name1.value == undefined) {
        this.openSnackBar('חסר מנהל ישיר, נא ליצור קשר עם משאבי אנוש');
        this.isFinalSubmitInProgress = false;
        return;
      }
      this.Training_Request_Forms_B.controls['Date_Start'].setValue(this.datePipe.transform(this.Training_Request_Forms_B.value.Date_Start, 'yyyy-MM-dd'));
      this.Training_Request_Forms_B.controls['Date_End'].setValue(this.datePipe.transform(this.Training_Request_Forms_B.value.Date_End, 'yyyy-MM-dd'));
      this.Training_Request_Forms_C.controls['Request_Name'].setValue(this.datePipe.transform(this.Training_Request_Forms_C.value.Request_Name, 'yyyy-MM-dd'));
      this.Training_Request_Forms_E.controls['Opinion_Date'].setValue(this.datePipe.transform(this.Training_Request_Forms_E.controls['Opinion_Date'].value, 'yyyy-MM-dd'));
      this.Training_Request_Forms_I.controls['Opinion_Date'].setValue(this.datePipe.transform(this.Training_Request_Forms_I.controls['Opinion_Date'].value, 'yyyy-MM-dd'));
      this.Training_Request_Forms_F.controls['Opinion_Date'].setValue(this.datePipe.transform(this.Training_Request_Forms_F.controls['Opinion_Date'].value, 'yyyy-MM-dd'));
      this.ensureOpinionDateDefault();
      const cancelDateVal = this.Training_Request_Forms_H.controls['Cancel_Date'].value;
      this.Training_Request_Forms_H.controls['Cancel_Date'].setValue(
        cancelDateVal ? this.datePipe.transform(cancelDateVal, 'yyyy-MM-dd') : null
      );
      this.Training_Request_Forms_G.controls['Work_Start_Date'].setValue(this.datePipe.transform(this.Training_Request_Forms_G.value.Work_Start_Date, 'yyyy-MM-dd'));
      // const base64Data = this.Training_Request_Forms_B.controls['Program_Attached'].value;
      const base64Data2 = this.Training_Request_Forms_D.controls['OutSource_Company_Plan'].value;
      // const sizeBInBytes = (base64Data.length * 3) / 4 - (base64Data.endsWith("==") ? 2 : base64Data.endsWith("=") ? 1 : 0); // Base64 size calculation
      const sizeDInBytes = base64Data2 == null ? 0 : (base64Data2.length * 3) / 4 - (base64Data2.endsWith("==") ? 2 : base64Data2.endsWith("=") ? 1 : 0); // Base64 size calculation
      // const sizeInBytes = sizeBInBytes + sizeDInBytes; // Set limit (5MB in this example)
      const maxSize = 10 * 1024 * 1024; // Set limit (5MB in this example)

      // if (sizeInBytes > maxSize) {
      //   throw new Error("Base64 data is too large! Limit 10MB");
      // }
      this.isFinalSubmitInProgress = true;
      this.http
        .post(environment.url + "SaveTrainingRequestForm", {
          A: this.Training_Request_Forms_A.getRawValue(),
          B: this.Training_Request_Forms_B.getRawValue(),
          C: this.Training_Request_Forms_C.getRawValue(),
          D: this.Training_Request_Forms_D.getRawValue(),
          E: this.Training_Request_Forms_E.getRawValue(),
          I: this.Training_Request_Forms_I.getRawValue(),
          F: this.Training_Request_Forms_F.getRawValue(),
          H: this.Training_Request_Forms_H.getRawValue(),
          G: this.Training_Request_Forms_G.getRawValue(),
          Send_Response: final,
        })
        .subscribe((Response) => {
          if (Response["d"] != 0) {
            this.openSnackBar('נשמר בהצלחה');
            this.submitAttachedFiles(Response["d"]);
            if (final == 1) this.dialogRef.close(Response["d"]);
            else this.dialogRef.close(null);
          } else {
            this.isFinalSubmitInProgress = false;
            this.openSnackBar('תקלה! לא נשמר');
          }
        }, () => {
          this.isFinalSubmitInProgress = false;
          this.openSnackBar('תקלה! לא נשמר');
        });
    } else {
      this.isFinalSubmitInProgress = false;
      this.openSnackBar('שדה/ות לא תקינים/חסרים');
    }
  }

  submitAttachedFiles(idfk) {
    // let file_data = {
    //   Row_ID: file.Row_ID,
    //   Program_String: file.Program_String,
    //   Size: file.Size,
    //   status: true,
    //   Training_Request_Forms_A_IDFK: idfk,
    //   FileObject: file.FileObject
    // }
    const programs = this.AttachmentsForm.controls['Training_Request_Program_Attach'].value.filter(x => x != null);
    for (let i = 0; i < programs.length; i++) {
      this.http
        .post(environment.url + "SaveForm_Program_Attached", {
          program: programs[i],
          idfk: idfk
        })
        .subscribe((Response) => {
          if (Response["d"] != 0) {
            this.openSnackBar('נשמר בהצלחה');
          } else {
            this.openSnackBar('תקלה! לא נשמר');
          }
        });
    }
  }

  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control); // recursive for nested groups
      } else if (control instanceof FormArray) {
        control.controls.forEach(group => {
          if (group instanceof FormGroup) {
            this.markFormGroupTouched(group);
          } else {
            group.markAsTouched();
          }
        });
      } else {
        control.markAsTouched();
      }
    });
  }

}
