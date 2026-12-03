
class Employee:

    def __init__(
        self,
        employee_id,
        name,
        department,
        job_title,
        salary,
        email
    ):
        self.__employee_id = employee_id
        self.__name = name
        self.__department = department
        self.__job_title = job_title
        self.__salary = salary
        self.__email = email

        if salary <= 0:
            raise ValueError("Salary must be greater than zero.")

    # Getters

    def get_employee_id(self):
        return self.__employee_id

    def get_name(self):
        return self.__name

    def get_department(self):
        return self.__department

    def get_job_title(self):
        return self.__job_title

    def get_salary(self):
        return self.__salary

    def get_email(self):
        return self.__email

    # Setters

    def set_name(self, name):
        if not name.strip():
            raise ValueError("Name cannot be empty.")
        self.__name = name

    def set_department(self, department):
        if not department.strip():
            raise ValueError("Department cannot be empty.")
        self.__department = department

    def set_job_title(self, job_title):
        if not job_title.strip():
            raise ValueError("Job title cannot be empty.")
        self.__job_title = job_title

    def set_salary(self, salary):
        if salary <= 0:
            raise ValueError("Salary must be greater than zero.")
        self.__salary = salary

    def set_email(self, email):
        if "@" not in email:
            raise ValueError("Invalid email address.")
        self.__email = email

    # Display employee

    def display_employee(self):
        print("\n<---- Employee Details ---->")

        print("Employee ID:", self.get_employee_id())
        print("Name:", self.get_name())
        print("Department:", self.get_department())
        print("Job Title:", self.get_job_title())
        print("Salary:", self.get_salary())
        print("Email:", self.get_email())

    # Convert object into dictionary

    def to_dict(self):
        return {
            "employee_id": self.get_employee_id(),
            "name": self.get_name(),
            "department": self.get_department(),
            "job_title": self.get_job_title(),
            "salary": self.get_salary(),
            "email": self.get_email()
        }

    # Convert dictionary into object

    @staticmethod
    def from_dict(data):
        return Employee(
            data["employee_id"],
            data["name"],
            data["department"],
            data["job_title"],
            data["salary"],
            data["email"]
        )


# class Employee :


#     def __init__(self,employee_id, name,department,job_title,salary,email ):
#         self.__employee_id =employee_id
#         self.__name = name
#         self.__department = department
#         self.__job_title = job_title
#         self.__salary =salary
#         self.__email =email

#     # print("<----get employee data ----->")

#     def get_employee_id(self):
#         return self.__employee_id

#     def get_name(self):
#         return self.__name

#     def get_department(self):
#         return self.__department

#     def get_job_title(self):
#         return self.__job_title

#     def get_salary(self):
#         return self.__salary

#     def get_email(self):
#         return self.__email

#     # print("<----get employee data ----->")


#     # print("<----set employee data ----->")

#     def set_employee_id(self,employee_id):
#         self.__employee_id = employee_id

#     def set_name(self,name):
#             self.__name = name

#     def set_department(self,department):
#             self.__department = department

#     def set_job_title(self,job_title):
#             self.__job_title = job_title

#     def set_salary(self,salary):
#             if salary >0:
#                  self.__salary = salary
#             else:
#                  print("salary must be greater then zero")

#     def set_email(self,email):
#             self.__email = email

#     # print("<----set employee data ----->")
#     print()
#     print("<----printing employee data ----->")

#     def display_employee(self):

#          print("employee id :", self.get_employee_id())
#          print("employee name :", self.get_name())
#          print("employee department :", self.get_department())
#          print("employee job_title :", self.get_job_title())
#          print("employee salary :", self.get_salary())
#          print("employee email :", self.get_email())


#     print("<----printing employee data ----->")


#     def to_dict(self):
#         return {
#             "employee_id": self.get_employee_id(),
#             "name": self.get_name(),
#             "department": self.get_department(),
#             "job_title": self.get_job_title(),
#             "salary": self.get_salary(),
#             "email": self.get_email()
#         }
#     @staticmethod
#     def from_dict(data):
#         return Employee(
#             data["employee_id"],
#             data["name"],
#             data["department"],
#             data["job_title"],
#             data["salary"],
#             data["email"]
#         )
# # emp = Employee("EMP001","Rahul Sharma","IT","Software Developer",45000,"rahul.sharma@gmail.com")

# # print("name :",)
# # print("employee  :", emp.display_employee())
