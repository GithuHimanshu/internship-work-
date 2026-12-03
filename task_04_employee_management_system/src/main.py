
from employee_app import EmployeeApp

from employee import Employee
from employee_manager import EmployeeManager
print("<------welcome to employee management system------>")


manager = EmployeeManager()

app = EmployeeApp()
app.run()
# try:

#     # employee = Employee(
#     #     "EMP003",
#     #     "Amit Kumar",
#     #     "Finance",
#     #     "Accountant",
#     #     40000,
#     #     "amit.kumar@example.com"
#     # )

#     # manager.add_employee(employee,)

#     # print("Employee added successfully.")
#     employees = manager.get_all_employees()

#     for employee in employees:
#         employee.display_employee()

# except DuplicateEmployeeError as error:
#     print(error)

# except (FileStorageError, InvalidEmployeeDataError) as error:
#     print(error)

# import json

# student = {
#     "name": "Himanshu",
#     "age": 23,
#     "course": "MCA"
# }

# # Convert Python dictionary into JSON string
# data = json.dumps(student)

# print(type(data),data)
