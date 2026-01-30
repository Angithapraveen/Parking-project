# Valet Parking Management System - User Flow

```mermaid
flowchart TB
    Start([User Opens Application]) --> LoginPage[Login Page<br/>User sees login form]
    
    LoginPage --> EnterCredentials[User Enters<br/>Email & Password]
    EnterCredentials --> ClickLogin[User Clicks<br/>Login Button]
    
    ClickLogin --> ShowLoading[Show Loading Indicator<br/>Logging in...]
    ShowLoading --> ValidateCredentials{Are Credentials<br/>Valid?}
    
    ValidateCredentials -->|NO| HideLoading1[Hide Loading]
    HideLoading1 --> ShowError[Show Error Message<br/>Enter valid username or password]
    ShowError --> LoginPage
    
    ValidateCredentials -->|YES| LoginSuccess[Login Successful<br/>Token Saved]
    LoginSuccess --> CheckLocations{How Many<br/>Locations?}
    
    CheckLocations -->|0 Locations| ShowNoLocation[Show Message<br/>No location assigned]
    ShowNoLocation --> LoginPage
    
    CheckLocations -->|1 Location| AutoSelect[Auto-select<br/>Location]
    CheckLocations -->|Multiple Locations| ShowLocationDropdown[Show Location<br/>Dropdown Menu]
    
    ShowLocationDropdown --> UserSelectsLocation[User Selects<br/>Location]
    UserSelectsLocation --> RedirectDashboard[Redirect to<br/>Dashboard]
    
    AutoSelect --> RedirectDashboard
    
    RedirectDashboard --> DashboardPage[Dashboard Page<br/>Loads]
    
    DashboardPage --> ShowDashboardLoading[Show Loading Indicator<br/>Loading dashboard data...]
    ShowDashboardLoading --> LoadDashboardData[Load Dashboard Data]
    
    LoadDashboardData --> CheckDataLoad{Data Loaded<br/>Successfully?}
    
    CheckDataLoad -->|ERROR| ShowDashboardError[Show Error Message<br/>Failed to load data]
    CheckDataLoad -->|SUCCESS| HideDashboardLoading[Hide Loading]
    
    HideDashboardLoading --> DisplayDashboard[Display Dashboard:<br/>Summary Cards Available/Occupied/Active<br/>Parking Status by Floor<br/>Active Drivers List<br/>Return Requests List<br/>Recent Transactions]
    
    DisplayDashboard --> UserClicksMenu{User Clicks<br/>Navigation Menu}
    
    UserClicksMenu -->|Parking Status| ParkingStatusPage[Parking Status Page]
    UserClicksMenu -->|Transactions| TransactionsPage[Transactions Page]
    UserClicksMenu -->|Return Requests| ReturnRequestsPage[Return Requests Page]
    UserClicksMenu -->|Users| UsersPage[Users Page]
    UserClicksMenu -->|Reports| ReportsPage[Reports Page]
    UserClicksMenu -->|Dashboard| DashboardPage
    
    ParkingStatusPage --> ShowPageLoading1[Show Loading Indicator<br/>Loading parking status...]
    ShowPageLoading1 --> LoadParkingData[Load Parking Data]
    LoadParkingData --> CheckParkingLoad{Data Loaded<br/>Successfully?}
    CheckParkingLoad -->|ERROR| ShowParkingError[Show Error Message]
    CheckParkingLoad -->|SUCCESS| HidePageLoading1[Hide Loading]
    HidePageLoading1 --> DisplayParkingStatus[Display Parking Status:<br/>Summary Cards Total/Available/Occupied<br/>Slots Grid Grouped by Floor<br/>Status Colors]
    
    TransactionsPage --> ShowPageLoading2[Show Loading Indicator<br/>Loading transactions...]
    ShowPageLoading2 --> LoadTransactionsData[Load Transactions Data]
    LoadTransactionsData --> CheckTransactionsLoad{Data Loaded<br/>Successfully?}
    CheckTransactionsLoad -->|ERROR| ShowTransactionsError[Show Error Message]
    CheckTransactionsLoad -->|SUCCESS| HidePageLoading2[Hide Loading]
    HidePageLoading2 --> DisplayTransactions[Display Transactions:<br/>Summary Cards Total/Active/Completed<br/>Transactions Table<br/>Filters Status/Date Range]
    
    ReturnRequestsPage --> ShowPageLoading3[Show Loading Indicator<br/>Loading return requests...]
    ShowPageLoading3 --> LoadReturnRequestsData[Load Return Requests Data]
    LoadReturnRequestsData --> CheckReturnLoad{Data Loaded<br/>Successfully?}
    CheckReturnLoad -->|ERROR| ShowReturnError[Show Error Message]
    CheckReturnLoad -->|SUCCESS| HidePageLoading3[Hide Loading]
    HidePageLoading3 --> DisplayReturnRequests[Display Return Requests:<br/>Table with Vehicle Info<br/>Status Badges PENDING/APPROVED<br/>Approve Button]
    
    UsersPage --> ShowPageLoading4[Show Loading Indicator<br/>Loading users...]
    ShowPageLoading4 --> LoadUsersData[Load Users Data]
    LoadUsersData --> CheckUsersLoad{Data Loaded<br/>Successfully?}
    CheckUsersLoad -->|ERROR| ShowUsersError[Show Error Message]
    CheckUsersLoad -->|SUCCESS| HidePageLoading4[Hide Loading]
    HidePageLoading4 --> DisplayUsers[Display Users:<br/>Summary Cards Total/Active/Inactive<br/>Users Table<br/>Filters Role/Status/Search<br/>Add User Button]
    
    ReportsPage --> ShowPageLoading5[Show Loading Indicator<br/>Loading reports...]
    ShowPageLoading5 --> LoadReportsData[Load Reports Data]
    LoadReportsData --> CheckReportsLoad{Data Loaded<br/>Successfully?}
    CheckReportsLoad -->|ERROR| ShowReportsError[Show Error Message]
    CheckReportsLoad -->|SUCCESS| HidePageLoading5[Hide Loading]
    HidePageLoading5 --> DisplayReports[Display Reports:<br/>Summary Cards Total/Active/Completed<br/>Charts Bar/Line/Pie<br/>Detailed Table<br/>Filters Date/Vehicle/Status]
    
    DisplayParkingStatus --> UserAction{User Performs<br/>Action?}
    DisplayTransactions --> UserAction
    DisplayReturnRequests --> UserAction
    DisplayUsers --> UserAction
    DisplayReports --> UserAction
    
    UserAction -->|Approve Return| ClickApprove[User Clicks<br/>Approve Button]
    UserAction -->|Add User| ClickAddUser[User Clicks<br/>Add User Button]
    UserAction -->|Toggle Status| ClickToggle[User Clicks<br/>Status Toggle]
    UserAction -->|Apply Filters| ClickFilter[User Clicks<br/>Filter Button]
    UserAction -->|No Action| Wait[Wait for Action]
    
    ClickApprove --> ShowConfirmModal[Show Confirmation Modal<br/>Are you sure?]
    ShowConfirmModal --> UserConfirms{User<br/>Confirms?}
    UserConfirms -->|NO| CloseModal[Close Modal]
    UserConfirms -->|YES| ShowActionLoading[Show Loading Indicator<br/>Processing...]
    ShowActionLoading --> ProcessAction[Process Action]
    ProcessAction --> CheckActionSuccess{Action<br/>Successful?}
    CheckActionSuccess -->|ERROR| ShowActionError[Show Error Message<br/>Action failed]
    CheckActionSuccess -->|SUCCESS| ShowSuccessMessage[Show Success Message<br/>Action completed]
    ShowSuccessMessage --> RefreshPageData[Refresh Page Data]
    RefreshPageData --> DisplayParkingStatus
    RefreshPageData --> DisplayTransactions
    RefreshPageData --> DisplayReturnRequests
    RefreshPageData --> DisplayUsers
    RefreshPageData --> DisplayReports
    
    ClickAddUser --> ShowAddUserForm[Show Add User Form]
    ShowAddUserForm --> FillForm[User Fills Form]
    FillForm --> SubmitForm[User Clicks Submit]
    SubmitForm --> ShowActionLoading
    
    ClickToggle --> ShowActionLoading
    
    ClickFilter --> ApplyFilters[Apply Filters]
    ApplyFilters --> RefreshPageData
    
    Wait --> UserAction
    
    DisplayDashboard --> UserLogout{User Clicks<br/>Logout?}
    DisplayParkingStatus --> UserLogout
    DisplayTransactions --> UserLogout
    DisplayReturnRequests --> UserLogout
    DisplayUsers --> UserLogout
    DisplayReports --> UserLogout
    
    UserLogout -->|YES| ClearData[Clear All Data<br/>Remove Token<br/>Clear User Info]
    ClearData --> RedirectLogin[Redirect to<br/>Login Page]
    RedirectLogin --> LoginPage
    
    classDef uiPage fill:#e3f2fd,stroke:#1976d2,stroke-width:2px
    classDef userAction fill:#e8f5e9,stroke:#388e3c,stroke-width:2px
    classDef decision fill:#fce4ec,stroke:#c2185b,stroke-width:2px
    classDef error fill:#ffebee,stroke:#d32f2f,stroke-width:2px
    classDef loading fill:#fff9c4,stroke:#f57f17,stroke-width:2px
    classDef success fill:#c8e6c9,stroke:#388e3c,stroke-width:2px
    
    class LoginPage,DashboardPage,ParkingStatusPage,TransactionsPage,ReturnRequestsPage,UsersPage,ReportsPage,DisplayDashboard,DisplayParkingStatus,DisplayTransactions,DisplayReturnRequests,DisplayUsers,DisplayReports uiPage
    class EnterCredentials,ClickLogin,UserSelectsLocation,ClickApprove,ClickAddUser,ClickToggle,ClickFilter,UserConfirms,FillForm,SubmitForm userAction
    class ValidateCredentials,CheckLocations,CheckDataLoad,UserClicksMenu,CheckParkingLoad,CheckTransactionsLoad,CheckReturnLoad,CheckUsersLoad,CheckReportsLoad,UserAction,UserConfirms,CheckActionSuccess,UserLogout decision
    class ShowError,ShowNoLocation,ShowDashboardError,ShowParkingError,ShowTransactionsError,ShowReturnError,ShowUsersError,ShowReportsError,ShowActionError error
    class ShowLoading,ShowDashboardLoading,ShowPageLoading1,ShowPageLoading2,ShowPageLoading3,ShowPageLoading4,ShowPageLoading5,ShowActionLoading loading
    class LoginSuccess,ShowSuccessMessage,RefreshPageData success
```
